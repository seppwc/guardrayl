import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRoomClient } from "@guardrayl/rpc-client";
import { expect, it, onTestFinished, vi } from "vitest";
import { startWorker } from "../testing/local-worker";

type Api = {
  game: {
    press: { input: { roomId: string }; output: {}; errors: { locked: undefined } };
    view: { input: { roomId: string }; output: { presses: number; wasMe: boolean }; errors: {} };
  };
};

const roomId = "client";

it("a client comes back after the room restarts, and sees what happened before", async () => {
  const storageDir = mkdtempSync(join(tmpdir(), "guardrayl-room-client-"));
  onTestFinished(() => rmSync(storageDir, { recursive: true, force: true }));
  const firstWorker = await startWorker(storageDir);
  const { port, host } = await firstWorker.ready;
  const views: unknown[] = [];
  const statuses: string[] = [];
  const client = createRoomClient<Api>({
    url: `ws://${host}/rooms/${roomId}`,
    authorization: "Bearer ann",
    onStatus: (status) => statuses.push(status),
  });
  onTestFinished(() => client.close());
  client.watch.game.view({ roomId }, (outcome) => views.push(outcome));
  await vi.waitFor(() => expect(views).not.toEqual([]));

  const outcome = await client.call.game.press({ roomId });
  await firstWorker.dispose();
  await vi.waitFor(() => expect(statuses.at(-1)).toBe("connecting"));
  const viewsBefore = views.length;
  const secondWorker = await startWorker(storageDir, Number(port));
  onTestFinished(() => secondWorker.dispose());
  await vi.waitFor(() => expect(views.length).toBeGreaterThan(viewsBefore), { timeout: 8_000 });

  expect(outcome).toEqual({ ok: true, data: {} });
  expect(views.at(-1)).toMatchObject({ ok: true, data: { presses: 1, wasMe: true } });
  expect(statuses).toEqual(["connected", "connecting", "connected"]);
}, 15_000);
