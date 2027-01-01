import type { Actor, App, Authenticate, OperationOutcome } from "guardrayl";
import { authenticateWithSession } from "guardrayl/runtime";
import type { ClientMessage } from "../connections/client-message";
import type { Connection, CredentialHeaders, Watch } from "../connections/connection";
import { CLOSE_CODES } from "../connections/server-message";
import type { RoomOperations } from "./room-operations";
import type { RoomOptions } from "./room-options";
import type { RoomStorage } from "../storage/room-storage";
import type { DueTimer } from "../storage/timers";

const RETRY_BASE_MS = 1_000;
const MAX_RETRY_DELAY_MS = 60_000;
const MAX_TIMER_FAILURES = 10;
/** Nothing is wrong with the command itself, so the same call can succeed later. */
const PASSING_ERRORS: ReadonlySet<string> = new Set(["internal", "conflict"]);

const TOO_MANY_WATCHES: OperationOutcome = Object.freeze({ ok: false, error: "tooManyWatches" });

export interface LiveRoomOptions {
  readonly id: string;
  readonly app: App;
  readonly room: RoomOptions;
  readonly operations: RoomOperations;
  readonly storage: RoomStorage;
  /** Every connection, including those from before the room slept. */
  readonly connections: () => readonly Connection[];
}

function hasPassingError(outcome: OperationOutcome): boolean {
  return !outcome.ok && PASSING_ERRORS.has(outcome.error);
}

function isSameActor(first: Actor, second: Actor): boolean {
  return first.id === second.id && first.role === second.role;
}

/** What happens in one room. The caller must wait for each method before it calls the next. */
export class LiveRoom {
  private readonly options: LiveRoomOptions;
  private readonly authenticate?: Authenticate;

  constructor(options: LiveRoomOptions) {
    const { authenticate, session } = options.app;
    this.options = options;
    this.authenticate = authenticate ?? (session && authenticateWithSession(session));
  }

  async greet(
    connection: Connection,
    headers: CredentialHeaders,
    now: number,
  ): Promise<void> {
    const { id, storage } = this.options;
    const actor = await this.authenticate?.({ name: "room", input: { roomId: id }, headers: { ...headers } });
    connection.identify(id, actor ?? null);
    connection.send({ type: "ready" });
    await storage.markActive(now);
    await this.updatePresence();
  }

  async answer(
    connection: Connection,
    message: Exclude<ClientMessage, { type: "hello" }>,
    now: number,
  ): Promise<void> {
    switch (message.type) {
      case "call":
        return this.call(connection, message, now);
      case "watch":
        return this.watch(connection, message);
      case "unwatch":
        return connection.removeWatch(message.id);
    }
  }

  /**
   * Tells the app who came and who left since the last time. `closing` is the connection that
   * is about to go, if any.
   */
  async updatePresence(closing?: WebSocket): Promise<void> {
    const { room, storage, connections } = this.options;
    const { presentActors } = storage;
    const connected = connections()
      .filter((connection) => connection.isOpen && !connection.uses(closing))
      .flatMap(({ actor }) => actor ?? []);
    const known = presentActors.list();
    const isIn = (actors: readonly Actor[]) => (actor: Actor) =>
      actors.some((other) => isSameActor(actor, other));

    const joined = connected.filter(
      (actor, index) => !isIn(known)(actor) && !isIn(connected.slice(0, index))(actor),
    );
    const left = known.filter((actor) => !isIn(connected)(actor));
    for (const actor of joined) {
      if (await this.announce(room.presence?.joined, actor)) presentActors.add(actor);
    }
    for (const actor of left) {
      if (await this.announce(room.presence?.left, actor)) presentActors.remove(actor);
    }
    if (joined.length + left.length > 0) {
      await this.refreshWatches();
    }
  }

  /** Runs the timers that are due. */
  async runTimers(now: number): Promise<void> {
    const { storage } = this.options;
    const dueTimers = storage.timers.findDue(now);
    for (const timer of dueTimers) {
      await this.runTimer(timer, now);
    }
    if (dueTimers.length > 0) {
      await this.refreshWatches();
    }
  }

  async delete(): Promise<void> {
    const { storage, connections } = this.options;
    for (const connection of connections()) {
      connection.closeDeleted(CLOSE_CODES.roomDeleted, "The room was deleted");
    }
    await storage.deleteEverything();
  }

  private async call(
    connection: Connection,
    { id, name, input }: Watch,
    now: number,
  ): Promise<void> {
    const { operations, storage } = this.options;
    const outcome = await operations.execute({ name, input, actor: connection.actor });
    connection.send({ type: "result", id, outcome });
    if (operations.kindOf(name) !== "command") {
      return;
    }
    await storage.markActive(now);
    if (outcome.ok) {
      await this.refreshWatches();
    }
  }

  private async watch(connection: Connection, { id, name, input }: Watch): Promise<void> {
    const watch = { id, name, input };
    if (connection.addWatch(watch)) {
      await this.update(connection, watch);
    } else {
      connection.send({ type: "update", id, outcome: TOO_MANY_WATCHES });
    }
  }

  private async refreshWatches(): Promise<void> {
    for (const connection of this.options.connections()) {
      for (const watch of connection.isOpen ? connection.watches : []) {
        await this.update(connection, watch);
      }
    }
  }

  private async update(connection: Connection, { id, name, input }: Watch): Promise<void> {
    const outcome = await this.options.operations.query({ name, input, actor: connection.actor });
    connection.send({ type: "update", id, outcome });
  }

  /** Returns whether the app knows now. A declared failure is an answer too. */
  private async announce(command: string | undefined, actor: Actor): Promise<boolean> {
    if (command === undefined) {
      return true;
    }
    const { id: roomId, operations } = this.options;
    return !hasPassingError(await operations.execute({ name: command, input: { roomId }, actor }));
  }

  private async runTimer(timer: DueTimer, now: number): Promise<void> {
    const { app, room, operations, storage } = this.options;
    const { operation: name, input, failures } = timer;
    const outcome = await operations.execute({ name, input, actor: room.timerActor ?? null });
    if (!hasPassingError(outcome)) {
      storage.timers.remove(timer);
      return;
    }
    if (failures + 1 < MAX_TIMER_FAILURES) {
      const delay = Math.min(RETRY_BASE_MS * 2 ** failures, MAX_RETRY_DELAY_MS);
      storage.timers.retry(timer, now + delay);
      return;
    }
    storage.timers.remove(timer);
    app.onError?.(new Error(`Timer "${timer.name}" failed ${MAX_TIMER_FAILURES} times.`), {
      name,
      input,
    });
  }
}
