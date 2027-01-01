import type { Miniflare } from "miniflare";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startNotes } from "../testing/local-notes";

describe("appWorker in the runtime of Cloudflare", () => {
  let worker: Miniflare;

  beforeAll(async () => {
    worker = await startNotes();
  });

  afterAll(() => worker.dispose());

  it("gives a query its input from the URL", async () => {
    const response = await worker.dispatchFetch("http://notes.example/rpc/notes.echo?text=hi");

    expect(await response.json()).toEqual({ ok: true, data: { text: "hi" } });
  });

  it("starts a session with a form, and shows a page to its member", async () => {
    const signedIn = await worker.dispatchFetch(
      "http://notes.example/rpc/notes.signIn?redirect=/notes/home",
      { method: "POST", body: new URLSearchParams({ name: "ann" }), redirect: "manual" },
    );
    const cookie = signedIn.headers.get("set-cookie")!.split(";")[0]!;

    const home = await worker.dispatchFetch("http://notes.example/notes/home", {
      headers: { cookie },
    });

    expect(signedIn.status).toBe(303);
    expect(await home.text()).toBe("<h1>Notes of ann</h1>");
  });

  it("refuses a body that is larger than the limit of the app", async () => {
    const response = await worker.dispatchFetch("http://notes.example/rpc/notes.signIn", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "a".repeat(1_001) }),
    });

    expect(response.status).toBe(413);
  });

  it("answers without a body when a public file did not change", async () => {
    const url = "http://notes.example/public/site.css";
    const first = await worker.dispatchFetch(url);

    const second = await worker.dispatchFetch(url, {
      headers: { "if-none-match": first.headers.get("etag")! },
    });

    expect(await first.text()).toBe("h1 { color: green }");
    expect(second.status).toBe(304);
  });

  it("tells the app the address of the client", async () => {
    const response = await worker.dispatchFetch("http://notes.example/rpc/notes.echo?text=hi", {
      headers: { "cf-connecting-ip": "203.0.113.9" },
    });

    expect(response.status).toBe(429);
  });

  it("serves only the named parts", async () => {
    const response = await worker.dispatchFetch("http://sign-in.example/rpc/notes.echo?text=hi");

    expect(response.status).toBe(404);
  });

  it("leaves the URLs of rooms to roomWorker", async () => {
    const response = await worker.dispatchFetch("http://notes.example/rooms/a");

    expect(response.status).toBe(426);
  });
});
