import { Readable } from "node:stream";
import type { ReadableStream as NodeReadableStream } from "node:stream/web";
import { createRequestHandler, type App, type AppParts, type HttpResponse } from "guardrayl";

/** A response with one of these cannot have a body, not even an empty one. */
const STATUSES_WITHOUT_BODY: ReadonlySet<number> = new Set([204, 205, 304]);

export interface WorkerHandler {
  fetch(request: Request): Promise<Response>;
}

function readBody({ body }: Request): Readable | Uint8Array {
  return body === null ? new Uint8Array() : Readable.fromWeb(body as unknown as NodeReadableStream);
}

function toResponse({ status, headers, body }: HttpResponse): Response {
  return new Response(STATUSES_WITHOUT_BODY.has(status) ? null : body, { status, headers });
}

/**
 * Creates the default export of a Worker that answers HTTP requests. It serves the whole app,
 * or only `parts` of it.
 */
export function worker<TView = unknown>(app: App<TView>, parts?: AppParts): WorkerHandler {
  const requestHandler = createRequestHandler(app, parts);
  return {
    async fetch(request) {
      const { pathname, search } = new URL(request.url);
      const headers = Object.fromEntries(request.headers);
      const handle = await requestHandler;
      const response = await handle({
        method: request.method,
        target: pathname + search,
        headers,
        body: readBody(request),
        clientAddress: headers["cf-connecting-ip"],
        signal: request.signal,
      });
      return toResponse(response);
    },
  };
}
