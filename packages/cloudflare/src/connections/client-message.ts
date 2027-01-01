/** What a client sends, as JSON. */
export type ClientMessage =
  /** Says who is connecting. It has to come first. */
  | { readonly type: "hello"; readonly authorization?: string }
  /** Runs an operation once. */
  | OperationMessage<"call">
  /** Runs a query now, and again whenever something changes. */
  | OperationMessage<"watch">
  | { readonly type: "unwatch"; readonly id: string };

interface OperationMessage<Type extends string> {
  readonly type: Type;
  /** Chosen by the client, to recognise the answers. */
  readonly id: string;
  readonly name: string;
  readonly input: unknown;
}

const MAX_ID_LENGTH = 64;

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function isId(id: unknown): id is string {
  return typeof id === "string" && id.length > 0 && id.length <= MAX_ID_LENGTH;
}

/** Returns `null` for anything that is not a message. */
export function parseClientMessage(text: string): ClientMessage | null {
  const message = parseJson(text);
  if (typeof message !== "object" || message === null) {
    return null;
  }
  const { type, id, name, input, authorization } = message as Readonly<Record<string, unknown>>;
  if (type === "hello") {
    if (authorization === undefined) {
      return { type };
    }
    return typeof authorization === "string" ? { type, authorization } : null;
  }
  if (!isId(id)) {
    return null;
  }
  if (type === "unwatch") {
    return { type, id };
  }
  const isOperation = (type === "call" || type === "watch") && typeof name === "string";
  return isOperation ? { type, id, name, input } : null;
}
