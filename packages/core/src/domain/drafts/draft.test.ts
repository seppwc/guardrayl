import { describe, expect, it } from "vitest";
import { t } from "../../schema/t";
import { aggregate } from "../aggregates/aggregate";
import { AggregateValidationError } from "../aggregates/invariants";
import { entity } from "../entities/entity";
import { strategy, StrategyValidationError } from "../strategies/strategy";
import { value } from "../values/value";
import type { Draft } from "./draft-types";

const Counter = value("Counter", t.object({ count: t.int() }), {
  add: ({ value: counter, create }, risk: number) => create({ count: counter.count + risk }),
});

const Player = entity("Player", t.object({ id: t.string(), points: t.int().min(0) }), {
  earn: ({ entity: player, update }, points: number) => update({ points: player.points + points }),
  lose({ entity: player, update }, points: number): number {
    const lost = Math.min(points, player.points);
    update({ points: player.points - lost });
    return lost;
  },
});

const GameSchema = t.object({
  id: t.string(),
  players: Player.list,
  counter: Counter,
  unlockAt: t.date(),
});

const Game = aggregate("Game", {
  state: GameSchema,
  errors: { locked: t.void() },
  actions: {
    press({ draft, fail }, playerId: string, points: number, isLocked = false) {
      Player.find(draft.players, playerId)?.earn(points);
      draft.counter = draft.counter.add(1);
      if (isLocked) return fail.locked();
      return draft;
    },
    postpone({ draft }) {
      draft.unlockAt.setTime(5000);
      return draft;
    },
    returnStateInstead({ state, draft }) {
      draft.counter = draft.counter.add(1);
      return state;
    },
  },
});

describe("drafts in an aggregate action", () => {
  it("become the next state, with the methods of its entities and values", () => {
    const game = createGame();

    const result = game.press("ann", 5);

    expect(result.ok).toBe(true);
    expect(game.state.players[0]?.earn(1).points).toBe(9);
    expect(game.state.counter.add(1).count).toBe(2);
  });

  it("leave the state from before the action as it was", () => {
    const game = createGame();
    const before = game.state;

    game.press("ann", 5);

    expect(before.players[0]?.points).toBe(3);
    expect(before.counter.count).toBe(0);
  });

  it("are thrown away if the action fails", () => {
    const game = createGame();

    const result = game.press("ann", 5, true);

    expect(result).toMatchObject({ ok: false, error: "locked" });
    expect(game.state.players[0]?.points).toBe(3);
  });

  it("are validated by the aggregate", () => {
    const Lamp = aggregate("Lamp", {
      state: t.object({ id: t.string(), level: t.int().max(10) }),
      errors: {},
      actions: {
        brighten({ draft }) {
          draft.level += 100;
          return draft;
        },
      },
    });
    const lamp = Lamp.create({ id: "l1", level: 1 });

    expect(() => lamp.brighten()).toThrow(AggregateValidationError);
    expect(lamp.state.level).toBe(1);
  });

  it("copy dates, which a method could change", () => {
    const game = createGame();
    const before = game.state.unlockAt;

    game.postpone();

    expect(before.getTime()).toBe(1000);
    expect(game.state.unlockAt.getTime()).toBe(5000);
  });

  it("cannot be used and then left out of the result", () => {
    expect(() => createGame().returnStateInstead()).toThrow(
      'An action of "Game" used its draft, so it must return the draft or a failure.',
    );
  });

  function createGame() {
    return Game.create({
      id: "g1",
      players: [{ id: "ann", points: 3 }],
      counter: { count: 0 },
      unlockAt: new Date(1000),
    });
  }
});

describe("entities in a draft", () => {
  const Theft = strategy("Theft", {
    changes: t.object({ players: Player.list }),
    params: { take: t.object({ points: t.int().min(1) }) },
    variants: {
      take: ({ players }, { points }) => players[0]!.earn(players[1]!.lose(points)),
      nothing: () => {},
    },
  });

  it("can return something else than the entity that changed", () => {
    const after = Theft.use({ kind: "take", points: 9 }, createPlayers());

    expect(after.players.map(({ points }) => points)).toEqual([7, 0]);
  });

  it("changes a draft of an action in place", () => {
    const Table = aggregate("Table", {
      state: t.object({ id: t.string(), players: Player.list }),
      errors: {},
      actions: {
        rob({ draft }, points: number) {
          Theft.change({ kind: "take", points }, draft);
          return draft;
        },
      },
    });
    const table = Table.create({ id: "t1", ...createPlayers() });

    table.rob(2);

    expect(table.state.players.map(({ points }) => points)).toEqual([5, 2]);
  });

  it("refuses to change data that is not a draft", () => {
    const table = Object.freeze(createPlayers());

    // @ts-expect-error these players are not drafts
    expect(() => Theft.change({ kind: "nothing" }, table)).toThrow("can only change a draft");
  });

  it("rejects invalid parameters", () => {
    expect(() => Theft.use({ kind: "take", points: 0 }, createPlayers())).toThrow(
      StrategyValidationError,
    );
  });

  it("rejects a variant that returns data, which would be lost", () => {
    // @ts-expect-error a variant changes the draft
    const Broken = strategy("Broken", {
      changes: t.object({ count: t.int() }),
      variants: {
        raise: (draft) => ({ count: draft.count + 1 }),
      },
    });

    expect(() => Broken.use({ kind: "raise" }, { count: 1 })).toThrow("must change the draft");
  });

  it("knows the parameters of each variant", () => {
    const check = () => {
      // @ts-expect-error take needs points
      Theft.use({ kind: "take" }, createPlayers());
      // @ts-expect-error there is no such variant
      Theft.use({ kind: "tkae", points: 1 }, createPlayers());
    };

    expect(check).toThrow(StrategyValidationError);
  });

  it("throws outside a draft if a method would lose its change", () => {
    const player = Player.create({ id: "ann", points: 3 });

    expect(() => player.lose(2)).toThrow("Player.lose() would lose its change");
  });

  it("does not accept an entity where a draft is needed", () => {
    const player = Player.create({ id: "ann", points: 3 });
    const reward = (draft: Draft<typeof player>) => draft.id;

    // @ts-expect-error its methods would not change it
    expect(reward(player)).toBe("ann");
  });

  function createPlayers() {
    return {
      players: [
        { id: "ann", points: 3 },
        { id: "bob", points: 4 },
      ],
    };
  }
});
