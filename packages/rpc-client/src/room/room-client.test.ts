import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { createRoomClient, RoomDisconnectedError, type RoomClient, type RoomStatus } from "../index";
import { FakeWebSocket } from "../testing/fake-web-socket";

type Api = {
  quiz: {
    buzz: { input: { roomId: string }; output: {}; errors: { tooLate: undefined } };
    viewBuzzer: { input: { roomId: string }; output: { takenBy: string | null }; errors: {} };
  };
};

const ROOM = "wss://quiz.example/rooms/1";
const roomId = "1";
const FIRST_RETRY_MS = 500;
const LONGEST_RETRY_MS = 10_000;

describe("createRoomClient", () => {
  let client: RoomClient<Api>;
  const statuses: RoomStatus[] = [];

  beforeEach(() => {
    vi.useFakeTimers();
    FakeWebSocket.opened = [];
    statuses.length = 0;
  });

  afterEach(() => {
    client.close();
    vi.useRealTimers();
  });

  it("says hello with fresh credentials for each connection", async () => {
    const tokens = ["first", "second"];
    client = connect({ authorization: async () => `Bearer ${tokens.shift()}` });
    await FakeWebSocket.newest.accept();

    FakeWebSocket.newest.lose();
    await vi.advanceTimersByTimeAsync(FIRST_RETRY_MS);
    await FakeWebSocket.newest.accept();

    expect(FakeWebSocket.opened.map(({ sent }) => sent[0])).toEqual([
      '{"type":"hello","authorization":"Bearer first"}',
      '{"type":"hello","authorization":"Bearer second"}',
    ]);
    expect(FakeWebSocket.newest.url).toBe(ROOM);
  });

  it("resolves a call with its own outcome", async () => {
    client = connect();
    await FakeWebSocket.newest.accept();

    const first = client.call.quiz.buzz({ roomId });
    const second = client.call.quiz.buzz({ roomId });
    FakeWebSocket.newest.receive({ type: "result", id: "2", outcome: { ok: false, error: "tooLate" } });
    FakeWebSocket.newest.receive({ type: "result", id: "1", outcome: { ok: true, data: {} } });

    expect(FakeWebSocket.newest.sent[1]).toBe(
      '{"type":"call","id":"1","name":"quiz.buzz","input":{"roomId":"1"}}',
    );
    expect(await first).toEqual({ ok: true, data: {} });
    expect(await second).toEqual({ ok: false, error: "tooLate" });
  });

  it("rejects a call while there is no connection, and never sends it later", async () => {
    client = connect();

    const call = client.call.quiz.buzz({ roomId });

    await expect(call).rejects.toThrow(RoomDisconnectedError);
    await FakeWebSocket.newest.accept();
    expect(FakeWebSocket.newest.sent).toEqual(['{"type":"hello"}']);
  });

  it("rejects a call whose answer is lost with the connection", async () => {
    client = connect();
    await FakeWebSocket.newest.accept();
    const call = client.call.quiz.buzz({ roomId });

    FakeWebSocket.newest.lose();

    await expect(call).rejects.toThrow('"quiz.buzz" got no answer');
  });

  it("watches again after a lost connection, but not what was stopped", async () => {
    client = connect();
    const seen: unknown[] = [];
    client.watch.quiz.viewBuzzer({ roomId }, (outcome) => seen.push(outcome));
    const stop = client.watch.quiz.viewBuzzer({ roomId: "2" }, (outcome) => seen.push(outcome));
    await FakeWebSocket.newest.accept();
    stop();

    FakeWebSocket.newest.lose();
    await vi.advanceTimersByTimeAsync(FIRST_RETRY_MS);
    await FakeWebSocket.newest.accept();
    FakeWebSocket.newest.receive({ type: "update", id: "1", outcome: { ok: true, data: { takenBy: "ann" } } });

    expect(FakeWebSocket.newest.sent).toEqual([
      '{"type":"hello"}',
      '{"type":"watch","id":"1","name":"quiz.viewBuzzer","input":{"roomId":"1"}}',
    ]);
    expect(seen).toEqual([{ ok: true, data: { takenBy: "ann" } }]);
  });

  it("gives up on a connection that stops answering, and opens another", async () => {
    client = connect();
    const silent = FakeWebSocket.newest;
    await silent.accept();

    await vi.advanceTimersByTimeAsync(20_000);
    expect(silent.sent.at(-1)).toBe("ping");
    await vi.advanceTimersByTimeAsync(5_000);
    await vi.advanceTimersByTimeAsync(LONGEST_RETRY_MS);

    expect(silent.isClosedByClient).toBe(true);
    expect(FakeWebSocket.opened.length).toBeGreaterThan(1);
  });

  it("keeps a connection that answers", async () => {
    client = connect();
    await FakeWebSocket.newest.accept();

    await vi.advanceTimersByTimeAsync(20_000);
    FakeWebSocket.newest.receiveText("pong");
    await vi.advanceTimersByTimeAsync(5_000);

    expect(FakeWebSocket.opened).toHaveLength(1);
    expect(statuses).toEqual(["connected"]);
  });

  it("waits longer after each failed try, up to ten seconds", async () => {
    vi.spyOn(Math, "random").mockReturnValue(1);
    client = connect();
    const waits: number[] = [];

    for (let tries = 0; tries < 6; tries++) {
      const { length } = FakeWebSocket.opened;
      FakeWebSocket.newest.lose();
      const start = Date.now();
      while (FakeWebSocket.opened.length === length) await vi.advanceTimersByTimeAsync(100);
      waits.push(Date.now() - start);
    }
    vi.restoreAllMocks();

    expect(waits).toEqual([500, 1_000, 2_000, 4_000, 8_000, 10_000]);
  });

  it.each([1008, 4001])("does not come back after the final code %i", async (code) => {
    client = connect();
    await FakeWebSocket.newest.accept();

    FakeWebSocket.newest.lose(code);
    await vi.advanceTimersByTimeAsync(LONGEST_RETRY_MS);

    expect(FakeWebSocket.opened).toHaveLength(1);
    expect(statuses).toEqual(["connected", "closed"]);
  });

  it("tries again at once when the device is online again", async () => {
    const device = new EventTarget();
    vi.stubGlobal("addEventListener", device.addEventListener.bind(device));
    vi.stubGlobal("removeEventListener", device.removeEventListener.bind(device));
    client = connect();
    FakeWebSocket.newest.lose();

    device.dispatchEvent(new Event("online"));
    client.close();
    vi.unstubAllGlobals();

    expect(FakeWebSocket.opened).toHaveLength(2);
  });

  it("closes for good", async () => {
    client = connect();
    await FakeWebSocket.newest.accept();

    client.close();
    await vi.advanceTimersByTimeAsync(LONGEST_RETRY_MS);

    expect(FakeWebSocket.opened).toHaveLength(1);
    expect(FakeWebSocket.newest.isClosedByClient).toBe(true);
    await expect(client.call.quiz.buzz({ roomId })).rejects.toThrow(RoomDisconnectedError);
  });

  it("knows the types of each operation", () => {
    client = connect();

    client.watch.quiz.viewBuzzer({ roomId }, (outcome) => {
      if (outcome.ok) expectTypeOf(outcome.data).toEqualTypeOf<{ takenBy: string | null }>();
    });

    expectTypeOf(client.call.quiz.buzz).parameter(0).toEqualTypeOf<{ roomId: string }>();
  });

  function connect(options: { authorization?: () => Promise<string> } = {}): RoomClient<Api> {
    return createRoomClient<Api>({
      url: ROOM,
      onStatus: (status) => statuses.push(status),
      WebSocket: FakeWebSocket as unknown as typeof WebSocket,
      ...options,
    });
  }
});
