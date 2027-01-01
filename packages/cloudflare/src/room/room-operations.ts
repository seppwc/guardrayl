import type { Actor, App, OperationDefinition, OperationOutcome, TransactionPort } from "guardrayl";
import { connectOperations, type ConnectedOperations } from "guardrayl/runtime";
import type { RoomOptions } from "./room-options";

export interface OperationCall {
  readonly name: string;
  readonly input: unknown;
  readonly actor: Actor | null;
}

const NOT_FOUND: OperationOutcome = Object.freeze({ ok: false, error: "notFound" });

/** The operations that an app runs in a room. */
export class RoomOperations {
  private readonly connected: ConnectedOperations;

  private constructor(connected: ConnectedOperations) {
    this.connected = connected;
  }

  static async connect(
    app: App,
    { presence = {} }: RoomOptions,
    transaction: TransactionPort,
  ): Promise<RoomOperations> {
    const operations = new RoomOperations(await connectOperations({ ...app, transaction }));
    for (const command of [presence.joined, presence.left]) {
      if (command !== undefined) {
        operations.assertCommand(command, "Room option presence");
      }
    }
    return operations;
  }

  kindOf(name: string): OperationDefinition["kind"] | undefined {
    const { operations } = this.connected;
    return Object.hasOwn(operations, name) ? operations[name]?.kind : undefined;
  }

  assertCommand(name: string, user: string): void {
    if (this.kindOf(name) !== "command") {
      throw new Error(`${user} needs a command, but the app has no command "${name}".`);
    }
  }

  execute(call: OperationCall): Promise<OperationOutcome> {
    return this.connected.executor.execute(call);
  }

  /** Runs a query. Anything else is unknown to it, so that watching never changes anything. */
  async query(call: OperationCall): Promise<OperationOutcome> {
    return this.kindOf(call.name) === "query" ? this.execute(call) : NOT_FOUND;
  }
}
