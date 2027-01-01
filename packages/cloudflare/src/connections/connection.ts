import type { Actor } from "guardrayl";
import type { ServerMessage } from "./server-message";

export interface Watch {
  readonly id: string;
  readonly name: string;
  readonly input: unknown;
}

/** The headers of a request for a WebSocket that say who sent it. */
export interface CredentialHeaders {
  readonly authorization?: string;
  readonly cookie?: string;
}

/** What is kept with a WebSocket while the room sleeps. */
type Attachment =
  | { readonly state: "new"; readonly roomId: string; readonly headers: CredentialHeaders }
  | {
      readonly state: "ready";
      readonly roomId: string;
      readonly actor: Actor | null;
      readonly watches: readonly Watch[];
    }
  /** The room was deleted, so its end is not news. */
  | { readonly state: "deleted" };

/** These codes only describe how a connection ended, and cannot be sent. */
const UNSENDABLE_CLOSE_CODES: ReadonlySet<number> = new Set([1004, 1005, 1006, 1015]);

/** One WebSocket of a room. Everything about it survives when the room sleeps. */
export class Connection {
  private readonly socket: WebSocket;

  constructor(socket: WebSocket) {
    this.socket = socket;
  }

  /** Remembers a new connection, until it says hello. */
  start(roomId: string, headers: CredentialHeaders): void {
    this.write({ state: "new", roomId, headers });
  }

  get attachment(): Attachment {
    return this.socket.deserializeAttachment() as Attachment;
  }

  get isOpen(): boolean {
    return this.socket.readyState === WebSocket.OPEN;
  }

  uses(socket: WebSocket | undefined): boolean {
    return this.socket === socket;
  }

  get actor(): Actor | null {
    const { attachment } = this;
    return attachment.state === "ready" ? attachment.actor : null;
  }

  get watches(): readonly Watch[] {
    const { attachment } = this;
    return attachment.state === "ready" ? attachment.watches : [];
  }

  identify(roomId: string, actor: Actor | null): void {
    this.write({ state: "ready", roomId, actor, watches: [] });
  }

  /** Returns whether there was room for it. Cloudflare keeps at most 16 KB for a connection. */
  addWatch(watch: Watch): boolean {
    const { attachment } = this;
    if (attachment.state !== "ready") {
      return false;
    }
    const others = attachment.watches.filter(({ id }) => id !== watch.id);
    try {
      this.write({ ...attachment, watches: [...others, watch] });
      return true;
    } catch {
      // What was attached before is still there.
      return false;
    }
  }

  removeWatch(watchId: string): void {
    const { attachment } = this;
    if (attachment.state === "ready") {
      const watches = attachment.watches.filter(({ id }) => id !== watchId);
      this.write({ ...attachment, watches });
    }
  }

  send(message: ServerMessage): void {
    if (this.isOpen) {
      this.socket.send(JSON.stringify(message));
    }
  }

  close(code: number, reason: string): void {
    this.socket.close(code, reason);
  }

  closeDeleted(code: number, reason: string): void {
    this.write({ state: "deleted" });
    this.close(code, reason);
  }

  /** Answers the client that closes the connection, which older compatibility dates require. */
  completeClose(code: number): void {
    if (UNSENDABLE_CLOSE_CODES.has(code)) {
      this.socket.close();
    } else {
      this.socket.close(code);
    }
  }

  private write(attachment: Attachment): void {
    this.socket.serializeAttachment(attachment);
  }
}
