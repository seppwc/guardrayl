import { readFile } from "node:fs/promises";
import { parseOpenApiDocument } from "./openapi-document-parser";
import type { RpcOperation } from "./rpc-operation";

/** What to do about a response status, for those with a likely cause. */
const STATUS_HINTS: Readonly<Record<number, string>> = {
  401: ' Pass credentials with --header "<name>: <value>".',
  403: " These credentials may not read the document.",
  404: " Turn the endpoint on with app({ openapi: { access } }).",
};

function describeError(error: unknown): string {
  if (!(error instanceof Error)) {
    return String(error);
  }
  return error.cause instanceof Error ? error.cause.message : error.message;
}

/** Reads the operations from what `app({ openapi })` publishes at `/openapi.json`. */
export async function requestOperations(
  url: string,
  headers: Readonly<Record<string, string>>,
): Promise<RpcOperation[]> {
  const response = await fetch(url, { headers }).catch((error: unknown) => {
    throw new Error(`Could not request "${url}": ${describeError(error)}`, {
      cause: error,
    });
  });
  if (!response.ok) {
    const hint = STATUS_HINTS[response.status] ?? "";
    throw new Error(`"${url}" answered with status ${response.status}.${hint}`);
  }
  const body: unknown = await response.json().catch((error: unknown) => {
    throw new Error(`"${url}" did not answer with JSON.`, { cause: error });
  });
  return parseOpenApiDocument(body);
}

/** Reads the operations from a file with what `guardrayl openapi` prints. */
export async function readOperations(file: string): Promise<RpcOperation[]> {
  const text = await readFile(file, "utf8").catch((error: unknown) => {
    throw new Error(`Could not read "${file}": ${describeError(error)}`, { cause: error });
  });
  try {
    return parseOpenApiDocument(JSON.parse(text));
  } catch (error) {
    throw new Error(`"${file}" is not the document of an app: ${describeError(error)}`, {
      cause: error,
    });
  }
}
