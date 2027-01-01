import type { OperationOutcome } from "guardrayl";

/** What a room sends, as JSON. */
export type ServerMessage =
  /** The answer to `hello`. */
  | { readonly type: "ready" }
  /** The answer to `call`. */
  | { readonly type: "result"; readonly id: string; readonly outcome: OperationOutcome }
  /** What a watched query returns now. */
  | { readonly type: "update"; readonly id: string; readonly outcome: OperationOutcome };

/** `4000` to `4999` are for applications. */
export const CLOSE_CODES = Object.freeze({
  invalidMessage: 1008,
  messageTooBig: 1009,
  internalError: 1011,
  roomDeleted: 4001,
});
