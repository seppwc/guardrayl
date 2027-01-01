import { resolve } from "node:path";
import { build } from "esbuild";
import { Miniflare } from "miniflare";

/**
 * Runs the game in `workerd`, the runtime of Cloudflare. With `storageDir`, another worker can
 * continue with the same rooms.
 */
export async function startWorker(storageDir?: string, port = 0): Promise<Miniflare> {
  const { outputFiles } = await build({
    entryPoints: [resolve(__dirname, "worker-entry.ts")],
    bundle: true,
    format: "esm",
    target: "es2022",
    external: ["node:*"],
    write: false,
    logLevel: "error",
  });
  const worker = new Miniflare({
    modules: [{ type: "ESModule", path: "worker.js", contents: outputFiles[0]!.text }],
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
