import type { App } from "guardrayl";
import { parseClientMessage } from "../connections/client-message";
import { Connection } from "../connections/connection";
import { readCredentials } from "../connections/credentials";
import { CLOSE_CODES } from "../connections/server-message";
import { runInRoom } from "./current-room";
import { LiveRoom } from "./live-room";
import { RoomOperations } from "./room-operations";
import { assertRoomOptions, type RoomOptions } from "./room-options";
import { roomIdOf } from "../worker/room-url";
import { RoomStorage } from "../storage/room-storage";
import { TaskQueue } from "./task-queue";

const DEFAULT_MAX_MESSAGE_BYTES = 1_048_576;
const SWITCHING_PROTOCOLS = 101;
const NOT_FOUND = 404;

/** What Cloudflare calls on a room. */
export type RoomObject = Required<
  Pick<DurableObject, "fetch" | "alarm" | "webSocketMessage" | "webSocketClose" | "webSocketError">
>;

export type RoomClass = new (state: DurableObjectState, env: unknown) => RoomObject;

function assertAppFitsRoom({ transaction, outbox, sagas, idempotency }: App): void {
  const unsupported = Object.entries({ transaction, outbox, sagas, idempotency }).find(
    ([, value]) => value !== undefined,
  );
  if (unsupported) {
    throw new Error(
      `room() does not support the app option ${unsupported[0]}. A room has its own transaction.`,
    );
  }
}

/**
 * Creates the class of a Durable Object that runs an app for one room, such as a game or a
 * document. Clients call operations over a WebSocket, and watch queries, which run again after
 * each change. Export the class from the entry of your Worker.
 */
export function room<TView = unknown>(definedApp: App<TView>, options: RoomOptions = {}): RoomClass {
  // A room has no pages, so it does not matter what they render.
  const app = definedApp as unknown as App;
  assertAppFitsRoom(app);
  assertRoomOptions(options);
  const maxMessageBytes = app.maxBodyBytes ?? DEFAULT_MAX_MESSAGE_BYTES;

  return class Room implements RoomObject {
    private readonly state: DurableObjectState;
    private readonly storage: RoomStorage;
    private readonly queue = new TaskQueue();
    private operations?: RoomOperations;
    private openRoom?: LiveRoom;

    constructor(state: DurableObjectState, _env: unknown) {
      this.state = state;
      this.storage = new RoomStorage(state.storage, {
        migrations: options.migrations,
        deleteAfterIdleMs: options.deleteAfterIdleMs,
        assertTimerCanRun: (operation) => this.operations?.assertCommand(operation, "A timer"),
      });
      // Clients can check their connection without waking the room.
      state.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
    }

    async fetch(request: Request): Promise<Response> {
      const roomId = roomIdOf(request.url);
      if (roomId === null) {
        return new Response("Not found", { status: NOT_FOUND });
      }
      const credentials = readCredentials(request, app.cors);
      if (!credentials.accepted) {
        return new Response("Not accepted", { status: credentials.status });
      }
      const { 0: client, 1: server } = new WebSocketPair();
      this.state.acceptWebSocket(server);
      new Connection(server).start(roomId, credentials.headers);
      return new Response(null, { status: SWITCHING_PROTOCOLS, webSocket: client });
    }

    webSocketMessage(socket: WebSocket, message: string | ArrayBuffer): Promise<void> {
      return this.queue.run(async () => {
        try {
          await this.receive(new Connection(socket), message);
        } catch (error) {
          app.onError?.(error, { name: "room", input: undefined });
          new Connection(socket).close(CLOSE_CODES.internalError, "Internal error");
        }
      });
    }

    webSocketClose(socket: WebSocket, code: number): Promise<void> {
      new Connection(socket).completeClose(code);
      return this.leave(socket);
    }

    webSocketError(socket: WebSocket): Promise<void> {
      return this.leave(socket);
    }

    /** Cloudflare calls it again if it throws. */
    alarm(): Promise<void> {
      return this.queue.run(async () => {
        const roomId = this.storage.findRoomId();
        if (roomId === null) {
          return;
        }
        await this.inRoom(roomId, async (liveRoom) => {
          const now = Date.now();
          await liveRoom.runTimers(now);
          if (this.storage.deletionAt() <= now) {
            await liveRoom.delete();
            this.openRoom = undefined;
          } else {
            await this.storage.updateAlarm();
          }
        });
      });
    }

    private async receive(connection: Connection, data: string | ArrayBuffer): Promise<void> {
      if (typeof data !== "string") {
        return connection.close(CLOSE_CODES.invalidMessage, "Expected text");
      }
      if (new TextEncoder().encode(data).byteLength > maxMessageBytes) {
        return connection.close(CLOSE_CODES.messageTooBig, "Message too big");
      }
      const message = parseClientMessage(data);
      const { attachment } = connection;
      if (attachment.state === "deleted") {
        return;
      }
      const isNew = attachment.state === "new";
      if (!message || (message.type === "hello") !== isNew) {
        return connection.close(CLOSE_CODES.invalidMessage, "Invalid message");
      }
      await this.inRoom(attachment.roomId, async (liveRoom) => {
        const now = Date.now();
        if (message.type !== "hello") {
          return liveRoom.answer(connection, message, now);
        }
        const { authorization } = message;
        const headers = attachment.state === "new" ? attachment.headers : {};
        await liveRoom.greet(connection, { ...headers, ...(authorization && { authorization }) }, now);
      });
    }

    private leave(socket: WebSocket): Promise<void> {
      return this.queue.run(async () => {
        const { attachment } = new Connection(socket);
        if (attachment.state !== "ready" || this.storage.findRoomId() === null) {
          return;
        }
        await this.inRoom(attachment.roomId, (liveRoom) => liveRoom.updatePresence(socket));
      });
    }

    private async inRoom<T>(id: string, work: (liveRoom: LiveRoom) => Promise<T>): Promise<T> {
      const { sql } = this.state.storage;
      const { timers } = this.storage;
      const liveRoom = (this.openRoom ??= await this.open(id));
      return runInRoom({ id, sql, timers }, () => work(liveRoom));
    }

    private async open(id: string): Promise<LiveRoom> {
      this.operations ??= await RoomOperations.connect(app, options, this.storage.transaction);
      this.storage.open(id, Date.now());
      return new LiveRoom({
        id,
        app,
        room: options,
        operations: this.operations,
        storage: this.storage,
        connections: () => this.state.getWebSockets().map((socket) => new Connection(socket)),
      });
    }
  };
}
