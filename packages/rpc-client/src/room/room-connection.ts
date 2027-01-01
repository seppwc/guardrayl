import type { RpcOperationTypes, RpcOutcome } from "../rpc-client";
import { FINAL_CLOSE_CODES, PING, PONG, type RoomMessage } from "./room-message";

const FIRST_RETRY_MS = 500;
const MAX_RETRY_MS = 10_000;
const PING_INTERVAL_MS = 20_000;
/** A phone that lost its signal does not notice by itself. */
const PONG_TIMEOUT_MS = 5_000;
const NORMAL_CLOSE = 1000;

type Outcome = RpcOutcome<RpcOperationTypes>;
type Timer = ReturnType<typeof setTimeout>;

/**
 * `connecting` also while the client tries again after a lost connection. `closed` is final:
 * `close()` was called, or the room was deleted or did not understand the client.
 */
export type RoomStatus = "connecting" | "connected" | "closed";

/** The connection was lost before the answer came. A command may still have run. */
export class RoomDisconnectedError extends Error {
  constructor(operationName: string) {
    super(`"${operationName}" got no answer, because the room is not connected.`);
    this.name = "RoomDisconnectedError";
  }
}

export interface RoomConnectionOptions {
  readonly url: string;
  readonly authorization?: string | (() => string | Promise<string>);
  readonly onStatus?: (status: RoomStatus) => void;
  readonly WebSocket: typeof globalThis.WebSocket;
}

interface PendingCall {
  readonly name: string;
  readonly resolve: (outcome: Outcome) => void;
  readonly reject: (error: Error) => void;
}

interface ActiveWatch {
  readonly name: string;
  readonly input: unknown;
  readonly listener: (outcome: Outcome) => void;
}

/** A WebSocket to one room, which is opened again whenever it is lost. */
export class RoomConnection {
  private readonly options: RoomConnectionOptions;
  private readonly calls = new Map<string, PendingCall>();
  private readonly watches = new Map<string, ActiveWatch>();
  private socket?: WebSocket;
  private status: RoomStatus = "connecting";
  private lastId = 0;
  private failures = 0;
  private retryTimer?: Timer;
  private pingTimer?: Timer;
  private pongTimer?: Timer;
  private readonly checkNow = () => this.check();

  constructor(options: RoomConnectionOptions) {
    this.options = options;
    // A phone that is unlocked or finds its signal again should not wait for the next try.
    globalThis.addEventListener?.("online", this.checkNow);
    globalThis.document?.addEventListener("visibilitychange", this.checkNow);
    this.open();
  }

  call(name: string, input: unknown): Promise<Outcome> {
    if (this.status !== "connected") {
      return Promise.reject(new RoomDisconnectedError(name));
    }
    return new Promise((resolve, reject) => {
      const id = this.nextId();
      this.calls.set(id, { name, resolve, reject });
      this.send({ type: "call", id, name, input });
    });
  }

  /** Returns a function that stops it. */
  watch(name: string, input: unknown, listener: ActiveWatch["listener"]): () => void {
    const id = this.nextId();
    this.watches.set(id, { name, input, listener });
    if (this.status === "connected") {
      this.send({ type: "watch", id, name, input });
    }
    return () => {
      if (this.watches.delete(id) && this.status === "connected") {
        this.send({ type: "unwatch", id });
      }
    };
  }

  close(): void {
    const { socket } = this;
    this.finish();
    socket?.close(NORMAL_CLOSE);
  }

  private open(): void {
    const socket = new this.options.WebSocket(this.options.url);
    this.socket = socket;
    // What an abandoned socket still says does not matter.
    const whileCurrent =
      <Event>(handle: (event: Event) => void) =>
      (event: Event) => {
        if (this.socket === socket) handle(event);
      };
    socket.addEventListener("open", whileCurrent(() => void this.greet(socket)));
    socket.addEventListener("message", whileCurrent(({ data }) => this.receive(data)));
    socket.addEventListener("close", whileCurrent(({ code }) => this.lose(code)));
    // Waiting for an answer also finds a connection that never opens.
    this.expectAnswer();
  }

  private async greet(socket: WebSocket): Promise<void> {
    const { authorization } = this.options;
    try {
      const credentials = typeof authorization === "function" ? await authorization() : authorization;
      if (this.socket === socket) {
        this.send({ type: "hello", authorization: credentials });
      }
    } catch {
      // Without credentials, this try has failed like one without a connection.
      if (this.socket === socket) this.abandon();
    }
  }

  private receive(data: unknown): void {
    clearTimeout(this.pongTimer);
    this.pongTimer = undefined;
    if (data === PONG) {
      return;
    }
    const message = JSON.parse(String(data)) as RoomMessage;
    switch (message.type) {
      case "ready":
        return this.start();
      case "result":
        this.calls.get(message.id)?.resolve(message.outcome);
        this.calls.delete(message.id);
        return;
      case "update":
        return this.watches.get(message.id)?.listener(message.outcome);
    }
  }

  private start(): void {
    this.failures = 0;
    for (const [id, { name, input }] of this.watches) {
      this.send({ type: "watch", id, name, input });
    }
    this.pingTimer = setInterval(() => this.ping(), PING_INTERVAL_MS);
    this.setStatus("connected");
  }

  private ping(): void {
    this.socket?.send(PING);
    this.expectAnswer();
  }

  private expectAnswer(): void {
    this.pongTimer ??= setTimeout(() => this.abandon(), PONG_TIMEOUT_MS);
  }

  private check(): void {
    if (this.status === "connected") {
      this.ping();
    } else if (this.status === "connecting" && this.retryTimer !== undefined) {
      this.stopTimers();
      this.open();
    }
  }

  /** Gives up on a socket that does not answer. Closing it could take minutes. */
  private abandon(): void {
    const { socket } = this;
    this.lose();
    socket?.close();
  }

  private lose(code?: number): void {
    if (code !== undefined && FINAL_CLOSE_CODES.has(code)) {
      return this.finish();
    }
    this.reset();
    const longest = Math.min(FIRST_RETRY_MS * 2 ** this.failures, MAX_RETRY_MS);
    this.failures += 1;
    // At a random time, so that everybody in a room does not come back at the same moment.
    const delay = longest / 2 + (Math.random() * longest) / 2;
    this.retryTimer = setTimeout(() => {
      this.retryTimer = undefined;
      this.open();
    }, delay);
    this.setStatus("connecting");
  }

  private finish(): void {
    this.reset();
    this.watches.clear();
    globalThis.removeEventListener?.("online", this.checkNow);
    globalThis.document?.removeEventListener("visibilitychange", this.checkNow);
    this.setStatus("closed");
  }

  private reset(): void {
    this.socket = undefined;
    this.stopTimers();
    const lostCalls = [...this.calls.values()];
    this.calls.clear();
    for (const { name, reject } of lostCalls) {
      reject(new RoomDisconnectedError(name));
    }
  }

  private stopTimers(): void {
    clearTimeout(this.retryTimer);
    clearInterval(this.pingTimer);
    clearTimeout(this.pongTimer);
    this.retryTimer = this.pingTimer = this.pongTimer = undefined;
  }

  private setStatus(status: RoomStatus): void {
    if (this.status !== status) {
      this.status = status;
      this.options.onStatus?.(status);
    }
  }

  private send(message: unknown): void {
    this.socket?.send(JSON.stringify(message));
  }

  private nextId(): string {
    this.lastId += 1;
    return String(this.lastId);
  }
}
