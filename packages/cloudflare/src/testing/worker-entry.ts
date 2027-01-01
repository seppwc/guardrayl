import gameWorker, { readRoomStarts, shortWorker } from "./game-worker";

export { GameRoom, ShortRoom } from "./game-worker";

/** Rooms whose ID starts with `short` are deleted when nothing happens. */
export default {
  async fetch(request: Request, env: Parameters<typeof gameWorker.fetch>[1]): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === "/room-starts") {
      return Response.json(readRoomStarts());
    }
    const worker = pathname.startsWith("/rooms/short") ? shortWorker : gameWorker;
    return worker.fetch(request, env);
  },
};
