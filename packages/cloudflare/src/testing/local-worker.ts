import { Miniflare } from "miniflare";
import { bundleWorker } from "./bundle-worker";

/**
 * Runs the game in `workerd`, the runtime of Cloudflare. With `storageDir`, another worker can
 * continue with the same rooms.
 */
export async function startWorker(storageDir?: string, port = 0): Promise<Miniflare> {
  const worker = new Miniflare({
    modules: [{ type: "ESModule", path: "worker.js", contents: await bundleWorker("worker-entry.ts") }],
    port,
    durableObjectsPersist: storageDir ?? false,
    compatibilityDate: "2026-07-01",
    compatibilityFlags: ["nodejs_compat"],
    durableObjects: {
      GAME_ROOM: { className: "GameRoom", useSQLite: true },
      SHORT_ROOM: { className: "ShortRoom", useSQLite: true },
    },
  });
  await worker.ready;
  return worker;
}
