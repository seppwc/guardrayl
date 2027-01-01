import type { Miniflare } from "miniflare";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, onTestFinished } from "vitest";
import { startWorker } from "../testing/local-worker";
import { Player } from "../testing/player";

/** Cloudflare lets a room sleep after 10 seconds without events. */
const LONG_ENOUGH_TO_SLEEP_MS = 11_000;
const SLEEP_TEST_TIMEOUT_MS = 20_000;

describe("room in the runtime of Cloudflare", () => {
  let worker: Miniflare;

  beforeAll(async () => {
    worker = await startWorker();
  });

  afterAll(() => worker.dispose());

  it("counts only one of two presses at the same time", async () => {
    const ann = await Player.join(worker, "two-presses", "ann");
    const bob = await Player.join(worker, "two-presses", "bob");

    const outcomes = await Promise.all([
      ann.call("game.press", "two-presses"),
      bob.call("game.press", "two-presses"),
    ]);

    expect(outcomes).toContainEqual({ ok: true, data: {} });
    expect(outcomes).toContainEqual({ ok: false, error: "locked" });
  });

  it("sends everyone their own result of a watched query after a command", async () => {
    const ann = await Player.join(worker, "own-view", "ann");
    const bob = await Player.join(worker, "own-view", "bob");

    await ann.call("game.press", "own-view");

    expect(await ann.waitForView(({ presses }) => presses === 1)).toMatchObject({ wasMe: true });
    expect(await bob.waitForView(({ presses }) => presses === 1)).toMatchObject({ wasMe: false });
  });

  it("stops sending a query that is no longer watched", async () => {
    const ann = await Player.join(worker, "unwatch", "ann");
    ann.send({ type: "unwatch", id: "view" });

    await ann.call("game.press", "unwatch");
    await ann.call("game.view", "unwatch");

    expect(ann.view).toMatchObject({ presses: 0 });
  });

  it("runs the command of a timer and sends what changed", async () => {
    const ann = await Player.join(worker, "timer", "ann");

    await ann.call("game.press", "timer");
    await ann.waitForView(({ locked }) => locked === true);

    expect(await ann.waitForView(({ locked }) => locked === false)).toMatchObject({ presses: 1 });
  });

  it("tries the command of a timer again if it throws", async () => {
    const ann = await Player.join(worker, "timer-retry", "ann");

    await ann.call("game.pressWithFailingTimer", "timer-retry");
    await ann.waitForView(({ locked }) => locked === true);

    expect(await ann.waitForView(({ locked }) => locked === false)).toMatchObject({ presses: 1 });
  });

  it("saves neither the state nor the timer of a command that fails", async () => {
    const ann = await Player.join(worker, "rollback", "ann");

    const outcome = await ann.call("game.pressAndFail", "rollback");
    await new Promise((resolve) => setTimeout(resolve, 500));

    expect(outcome).toEqual({ ok: false, error: "tooLate" });
    expect(await ann.call("game.view", "rollback")).toMatchObject({ data: { presses: 0 } });
    // The arrival of Ann is the only thing that changed the game.
    expect(ann.messages.filter(({ type }) => type === "update")).toHaveLength(1);
  });

  it("tells the app when somebody's first connection opens and their last one closes", async () => {
    const ann = await Player.join(worker, "presence", "ann");
    const bob = await Player.join(worker, "presence", "bob");
    const bobAgain = await Player.join(worker, "presence", "bob");
    expect(ann.view).toMatchObject({ here: ["ann", "bob"] });

    bob.close();
    await ann.call("game.press", "presence");
    expect(await ann.waitForView(({ presses }) => presses === 1)).toMatchObject({ here: ["ann", "bob"] });
    bobAgain.close();

    expect(await ann.waitForView(({ here }) => String(here) === "ann")).toBeDefined();
  });

  it("notices who did not come back after a crash", async () => {
    const storageDir = mkdtempSync(join(tmpdir(), "guardrayl-rooms-"));
    onTestFinished(() => rmSync(storageDir, { recursive: true, force: true }));
    const crashedWorker = await startWorker(storageDir);
    await Player.join(crashedWorker, "crash", "ann");
    await Player.join(crashedWorker, "crash", "bob");
    await crashedWorker.dispose();
    const newWorker = await startWorker(storageDir);
    onTestFinished(() => newWorker.dispose());

    const ann = await Player.join(newWorker, "crash", "ann");

    expect(ann.view).toMatchObject({ here: ["ann"] });
  });

  it("keeps connections, actors, and watches while the room sleeps", async () => {
    const ann = await Player.join(worker, "sleep", "ann");
    const bob = await Player.join(worker, "sleep", "bob");
    const startsBefore = await countRoomStarts();
    await new Promise((resolve) => setTimeout(resolve, LONG_ENOUGH_TO_SLEEP_MS));

    await ann.call("game.press", "sleep");

    expect(await bob.waitForView(({ presses }) => presses === 1)).toMatchObject({
      here: ["ann", "bob"],
      wasMe: false,
    });
    expect(await countRoomStarts()).toBe(startsBefore + 1);
  }, SLEEP_TEST_TIMEOUT_MS);

  it("deletes an idle room, and starts again when somebody returns", async () => {
    const ann = await Player.join(worker, "short-idle", "ann");
    await ann.call("game.press", "short-idle");

    expect(await ann.waitForClose()).toBe(4001);
    const returning = await Player.join(worker, "short-idle", "ann");

    expect(await returning.waitForView(({ here }) => String(here) === "ann")).toMatchObject({ presses: 0 });
  });

  it("does not run a command that is watched", async () => {
    const ann = await Player.join(worker, "watched-command", "ann");

    ann.send({ type: "watch", id: "press", name: "game.press", input: { roomId: "watched-command" } });
    const { outcome } = await ann.waitFor(({ id }) => id === "press");

    expect(outcome).toEqual({ ok: false, error: "notFound" });
    expect(await ann.call("game.view", "watched-command")).toMatchObject({ data: { presses: 0 } });
  });

  it("does not let a player run the command of a timer", async () => {
    const ann = await Player.join(worker, "timer-access", "ann");

    expect(await ann.call("game.unlock", "timer-access")).toEqual({ ok: false, error: "forbidden" });
  });

  it("refuses a watch that does not fit in what Cloudflare keeps, and keeps the others", async () => {
    const ann = await Player.join(worker, "too-many", "ann");

    ann.send({ type: "watch", id: "big", name: "game.view", input: { roomId: "x".repeat(20_000) } });
    const { outcome } = await ann.waitFor(({ id }) => id === "big");
    await ann.call("game.press", "too-many");

    expect(outcome).toEqual({ ok: false, error: "tooManyWatches" });
    expect(await ann.waitForView(({ presses }) => presses === 1)).toBeDefined();
  });

  it.each([
    { problem: "no hello", text: '{"type":"call","id":"1","name":"game.view","input":{}}' },
    { problem: "no JSON", text: "hi" },
  ])("closes a connection that starts with $problem", async ({ text }) => {
    const stranger = await Player.connect(worker, "invalid");

    stranger.sendText(text);

    expect(await stranger.waitForClose()).toBe(1008);
  });

  it("answers a ping", async () => {
    const ann = await Player.join(worker, "ping", "ann");

    ann.sendText("ping");

    expect(await ann.waitFor(({ type }) => type === "pong")).toBeDefined();
  });

  it("refuses a connection from another site", async () => {
    const connecting = Player.connect(worker, "origin", { origin: "https://evil.example" });

    await expect(connecting).rejects.toThrow("Got status 403");
  });

  it.each([
    { path: "/rooms/", upgrade: "websocket", status: 404 },
    { path: "/rooms/a/b", upgrade: "websocket", status: 404 },
    { path: "/rooms/a", upgrade: "", status: 426 },
  ])("answers $path with $status when upgrade is '$upgrade'", async ({ path, upgrade, status }) => {
    const response = await worker.dispatchFetch(`http://game.example${path}`, { headers: { upgrade } });

    expect(response.status).toBe(status);
  });

  async function countRoomStarts(): Promise<number> {
    const response = await worker.dispatchFetch("http://game.example/room-starts");
    return (await response.json()) as number;
  }
});
