import type { RpcOperationTypes, RpcOutcome } from "../rpc-client";

type Outcome = RpcOutcome<RpcOperationTypes>;

/** What a room sends. `@guardrayl/cloudflare` has the other side. */
export type RoomMessage =
  | { readonly type: "ready" }
  | { readonly type: "result" | "update"; readonly id: string; readonly outcome: Outcome };

/** The answer to a `ping`, which is not JSON, so that it does not wake the room. */
export const PING = "ping";
export const PONG = "pong";

/** With these codes, a room says that connecting again would not help. */
export const FINAL_CLOSE_CODES: ReadonlySet<number> = new Set([
  1008, // The room did not understand the client.
  4001, // The room was deleted.
]);
