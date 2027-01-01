import type { WorkerHandler } from "./worker";
import { roomIdOf } from "./room-url";

const NOT_FOUND = 404;
const UPGRADE_REQUIRED = 426;

export interface RoomWorker<Env> {
  fetch(request: Request, env: Env): Promise<Response>;
}

/**
 * Connects WebSockets for `/rooms/<id>` to the room with that ID. Everything else goes to
 * `fallback`, such as `worker(app)`, or gets a `404` without one. `namespaceOf` returns the
 * binding of the room: `(env) => env.GAME_ROOM`.
 */
export function roomWorker<Env>(
  namespaceOf: (env: Env) => DurableObjectNamespace,
  fallback?: WorkerHandler,
): RoomWorker<Env> {
  return {
    async fetch(request, env) {
      const roomId = roomIdOf(request.url);
      if (roomId === null) {
        return fallback?.fetch(request) ?? new Response("Not found", { status: NOT_FOUND });
      }
      if (request.headers.get("upgrade")?.toLowerCase() !== "websocket") {
        return new Response("Expected a WebSocket", {
          status: UPGRADE_REQUIRED,
          headers: { upgrade: "websocket" },
        });
      }
      const namespace = namespaceOf(env);
      return namespace.get(namespace.idFromName(roomId)).fetch(request);
    },
  };
}
