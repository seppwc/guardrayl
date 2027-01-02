import { adapter, aggregate, app, command, defineRoles, query, readPort, repository, t, writePort } from "guardrayl";
import { currentRoom, room, roomWorker } from "../index";

/** A small game for the tests: the button locks after each press, until a timer unlocks it. */
const UNLOCK_AFTER_MS = 300;
const IDLE_MS = 1_500;

/** In the memory of the process, which outlives the objects of its rooms. */
let roomStarts = 0;
let failedUnlocks = 0;

const roles = defineRoles("player", "timer");
const roomInput = t.object({ roomId: t.string() });

const Game = aggregate("Game", {
  state: t.object({
    id: t.string(),
    locked: t.boolean(),
    presses: t.int(),
    lastPresser: t.string(),
    secretOf: t.string(),
    here: t.array(t.string()),
  }),
  errors: { locked: t.void() },
  actions: {
    press({ state, fail }, playerId: string) {
      if (state.locked) return fail.locked();
      return { ...state, locked: true, presses: state.presses + 1, lastPresser: playerId };
    },
    unlock: ({ state }) => ({ ...state, locked: false }),
    markHere: ({ state }, playerId: string) => ({ ...state, here: [...state.here, playerId].sort() }),
    markAway: ({ state }, playerId: string) => ({
      ...state,
      here: state.here.filter((id) => id !== playerId),
    }),
  },
});

const Games = repository(Game);
const GameLookup = readPort<{ find(id: string): Promise<ReturnType<typeof readGame>> }>("GameLookup");
const UnlockTimer = writePort<{ start(roomId: string, command?: string): void }>("UnlockTimer");

function readGame(id: string) {
  const [row] = currentRoom().sql.exec<{ state: string }>("SELECT state FROM games WHERE id = ?", id);
  const empty = { id, locked: false, presses: 0, lastPresser: "", secretOf: "", here: [] as string[] };
  return row ? (JSON.parse(row.state) as typeof empty) : empty;
}

const adapters = [
  adapter(Games, {
    get: async (id) => Game.rehydrate(readGame(id), 1),
    save: async ({ state }) => {
      currentRoom().sql.exec(
        "INSERT OR REPLACE INTO games (id, state) VALUES (?, ?)",
        state.id,
        JSON.stringify(state),
      );
    },
  }),
  adapter(GameLookup, { find: async (id) => readGame(id) }),
  adapter(UnlockTimer, {
    start: (roomId, operation = "game.unlock") =>
      currentRoom().timers.set("unlock", {
        operation,
        input: { roomId },
        at: new Date(Date.now() + UNLOCK_AFTER_MS),
      }),
  }),
];

const examples = [{ name: "rejects", input: {} as never, expect: { error: "invalidInput" } }] as const;

const press = command({
  access: roles.any("player"),
  schema: { input: roomInput, output: t.object({}), errors: Game.errors.pick("locked") },
  uses: { games: Games, unlockTimer: UnlockTimer },
  async run({ input, actor, uses, ok }) {
    const game = await uses.games.get(input.roomId);
    const result = game!.press(actor.id);
    if (!result.ok) return result.error;
    await uses.games.save(game!);
    uses.unlockTimer.start(input.roomId);
    return ok({});
  },
  examples,
});

/** Saves and starts a timer, and then fails. */
const pressAndFail = command({
  access: roles.any("player"),
  schema: { input: roomInput, output: t.object({}), errors: { tooLate: t.void() } },
  uses: { games: Games, unlockTimer: UnlockTimer },
  async run({ input, actor, uses, fail }) {
    const game = await uses.games.get(input.roomId);
    game!.press(actor.id);
    await uses.games.save(game!);
    uses.unlockTimer.start(input.roomId);
    return fail.tooLate();
  },
  examples,
});

const unlock = command({
  access: roles.any("timer"),
  schema: { input: roomInput, output: t.object({}), errors: {} },
  uses: { games: Games },
  async run({ input, uses, ok }) {
    const game = await uses.games.get(input.roomId);
    game!.unlock();
    await uses.games.save(game!);
    return ok({});
  },
  examples,
});

const pressWithFailingTimer = command({
  access: roles.any("player"),
  schema: { input: roomInput, output: t.object({}), errors: {} },
  uses: { games: Games, unlockTimer: UnlockTimer },
  async run({ input, actor, uses, ok }) {
    const game = await uses.games.get(input.roomId);
    game!.press(actor.id);
    await uses.games.save(game!);
    uses.unlockTimer.start(input.roomId, "game.unlockAtSecondTry");
    return ok({});
  },
  examples,
});

const unlockAtSecondTry = command({
  ...unlock,
  async run(context) {
    if (failedUnlocks === 0) {
      failedUnlocks += 1;
      throw new Error("The first try fails");
    }
    return unlock.run(context);
  },
});

const markHere = command({
  access: roles.any("player"),
  schema: { input: roomInput, output: t.object({}), errors: {} },
  uses: { games: Games },
  async run({ input, actor, uses, ok }) {
    const game = await uses.games.get(input.roomId);
    game!.markHere(actor.id);
    await uses.games.save(game!);
    return ok({});
  },
  examples,
});

const markAway = command({
  access: roles.any("player"),
  schema: { input: roomInput, output: t.object({}), errors: {} },
  uses: { games: Games },
  async run({ input, actor, uses, ok }) {
    const game = await uses.games.get(input.roomId);
    game!.markAway(actor.id);
    await uses.games.save(game!);
    return ok({});
  },
  examples,
});

const view = query({
  access: roles.any("player"),
  schema: {
    input: roomInput,
    output: t.object({
      locked: t.boolean(),
      presses: t.int(),
      wasMe: t.boolean(),
      here: t.array(t.string()),
    }),
    errors: {},
  },
  uses: { games: GameLookup },
  async run({ input, actor, uses, ok }) {
    const { locked, presses, lastPresser, here } = await uses.games.find(input.roomId);
    return ok({ locked, presses, wasMe: lastPresser === actor.id, here });
  },
  examples,
});

const game = app({
  contexts: {
    operations: {
      "game.press": press,
      "game.pressAndFail": pressAndFail,
      "game.pressWithFailingTimer": pressWithFailingTimer,
      "game.unlock": unlock,
      "game.unlockAtSecondTry": unlockAtSecondTry,
      "game.markHere": markHere,
      "game.markAway": markAway,
      "game.view": view,
    },
  },
  adapters,
  // The tests cause errors on purpose.
  onError: () => undefined,
  // Demo only: the name is the whole token.
  authenticate: ({ headers }) => {
    const name = /^Bearer (\w+)$/.exec(String(headers?.authorization))?.[1];
    return name === undefined ? null : { id: name, role: "player" };
  },
});

const options = {
  migrations: ["CREATE TABLE games (id TEXT PRIMARY KEY, state TEXT NOT NULL)"],
  timerActor: { id: "timer", role: "timer" },
  presence: { joined: "game.markHere", left: "game.markAway" },
};

interface Env {
  readonly GAME_ROOM: DurableObjectNamespace;
  readonly SHORT_ROOM: DurableObjectNamespace;
}

export class GameRoom extends room(game, options) {
  constructor(...args: ConstructorParameters<ReturnType<typeof room>>) {
    super(...args);
    roomStarts += 1;
  }
}
/** Is deleted soon after the last command. */
export const ShortRoom = room(game, { ...options, deleteAfterIdleMs: IDLE_MS });

export default roomWorker((env: Env) => env.GAME_ROOM);
export const readRoomStarts = () => roomStarts;
export const shortWorker = roomWorker((env: Env) => env.SHORT_ROOM);
