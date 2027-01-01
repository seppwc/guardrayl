import { resolve } from "node:path";
import { build } from "esbuild";

/** Where a Worker finds the files that were uploaded with it. */
const WORKER_URL = "file:///bundle/worker.js";

/** Bundles a file of this folder into the code of one Worker, as Wrangler does. */
export async function bundleWorker(entryFile: string): Promise<string> {
  const { outputFiles } = await build({
    entryPoints: [resolve(__dirname, entryFile)],
    bundle: true,
    format: "esm",
    target: "es2022",
    external: ["node:*"],
    define: { "import.meta.url": JSON.stringify(WORKER_URL) },
    write: false,
    logLevel: "error",
  });
  return outputFiles[0]!.text;
}
