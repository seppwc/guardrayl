import { lazyObject } from "../lazy-object";
import type { RpcApi, RpcOperationTypes, RpcOutcome } from "../rpc-client";
import { RoomConnection, type RoomStatus } from "./room-connection";

/** Call an operation as `calls.<context>.<operation>(input)`. */
export type RoomCalls<Api extends RpcApi> = {
  readonly [Context in keyof Api]: {
    readonly [Name in keyof Api[Context]]: (
      input: Api[Context][Name]["input"],
    ) => Promise<RpcOutcome<Api[Context][Name]>>;
  };
};

/** A connection has room for about a hundred small watches. */
export interface TooManyWatches {
  readonly ok: false;
  readonly error: "tooManyWatches";
  readonly data?: undefined;
}

/** Watch a query as `watches.<context>.<query>(input, listener)`. */
export type RoomWatches<Api extends RpcApi> = {
  readonly [Context in keyof Api]: {
    readonly [Name in keyof Api[Context]]: (
      input: Api[Context][Name]["input"],
      listener: (outcome: RpcOutcome<Api[Context][Name]> | TooManyWatches) => void,
    ) => () => void;
  };
};

export interface RoomClientOptions {
  /** The URL of the room, such as `wss://game.example.com/rooms/quiz-1`. */
  readonly url: string;
  /**
   * What `authenticate` gets as the `authorization` header, such as `Bearer <token>`. A
   * function is called for each new connection.
   */
  readonly authorization?: string | (() => string | Promise<string>);
  /** Called when the connection is made, is lost, or ends. It starts as `connecting`. */
  readonly onStatus?: (status: RoomStatus) => void;
  /** Replaces the global `WebSocket`. */
  readonly WebSocket?: typeof globalThis.WebSocket;
}

export interface RoomClient<Api extends RpcApi> {
  /**
   * Runs an operation once. It rejects with a `RoomDisconnectedError` while there is no
   * connection, and is never repeated by itself.
   */
  readonly call: RoomCalls<Api>;
  /**
   * Calls the listener with the result of a query, now and after every change, also when the
   * connection was lost in between. Returns a function that stops it.
   */
  readonly watch: RoomWatches<Api>;
  close(): void;
}

/**
 * Connects to a `room()` of `@guardrayl/cloudflare`, and connects again whenever the
 * connection is lost. `Api` is the type that `guardrayl rpc-types` writes.
 */
export function createRoomClient<Api extends RpcApi>({
  WebSocket = globalThis.WebSocket,
  ...options
}: RoomClientOptions): RoomClient<Api> {
  const connection = new RoomConnection({ ...options, WebSocket });
  const call = lazyObject((context) =>
    lazyObject(
      (operation) => (input: unknown) => connection.call(`${context}.${operation}`, input),
    ),
  );
  const watch = lazyObject((context) =>
    lazyObject(
      (query) => (input: unknown, listener: (outcome: RpcOutcome<RpcOperationTypes>) => void) =>
        connection.watch(`${context}.${query}`, input, listener),
    ),
  );
  return {
    call: call as RoomCalls<Api>,
    watch: watch as RoomWatches<Api>,
    close: () => connection.close(),
  };
}
