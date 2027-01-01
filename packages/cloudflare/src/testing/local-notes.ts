import { Miniflare } from "miniflare";
import { bundleWorker } from "./bundle-worker";

/** Runs an app with a page and a public file in `workerd`, the runtime of Cloudflare. */
export async function startNotes(): Promise<Miniflare> {
  const worker = new Miniflare({
    modules: [
      { type: "ESModule", path: "worker.js", contents: await bundleWorker("notes-worker.ts") },
      { type: "Text", path: "home.html", contents: "<h1>Notes of {{name}}</h1>" },
      { type: "Data", path: "public/site.css", contents: Buffer.from("h1 { color: green }") },
    ],
    compatibilityDate: "2026-07-01",
    compatibilityFlags: ["nodejs_compat"],
  });
  await worker.ready;
  return worker;
}
