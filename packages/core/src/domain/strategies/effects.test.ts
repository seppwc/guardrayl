import { describe, expect, it } from "vitest";
import { t, type Infer } from "../../schema/t";
import { entity } from "../entities/entity";
import { registry } from "../registries/registry";
import { strategy } from "./strategy";

const Player = entity(
  "Player",
  t.object({ id: t.string(), points: t.int().min(0), hasGuard: t.boolean() }),
  {
    earn: ({ entity: player, update }, points: number) =>
      update({ points: player.points + points }),
    lose({ entity: player, update }, points: number) {
      const lost = Math.min(points, player.points);
      return { player: update({ points: player.points - lost }), lost };
    },
    dropGuard: ({ update }) => update({ hasGuard: false }),
  },
);

const TurnSchema = t.object({
  presserId: t.string(),
  players: Player.list,
  result: t.object({
    targetId: t.nullable(t.string()),
    blocked: t.boolean(),
    amount: t.int(),
  }),
});
const StealParams = t.object({ percent: t.int().min(1).max(100) });

type Turn = Infer<typeof TurnSchema>;
type TurnPlayer = Infer<typeof Player>;

function hitRival(turn: Turn, rival: TurnPlayer, hit: (turn: Turn) => Turn): Turn {
  const blocked = rival.hasGuard;
  const aimed = {
    ...turn,
    result: { ...turn.result, targetId: rival.id, blocked },
  };
  if (!blocked) return hit(aimed);
  return {
    ...aimed,
    players: Player.replace(aimed.players, rival.dropGuard()),
  };
}

function steal(turn: Turn, { percent }: Infer<typeof StealParams>): Turn {
  const presser = Player.find(turn.players, turn.presserId)!;
  const rival = turn.players.find(({ id }) => id !== turn.presserId)!;
  return hitRival(turn, rival, (aimed) => {
    const { player: robbed, lost } = rival.lose(Math.ceil((rival.points * percent) / 100));
    return {
      ...aimed,
      result: { ...aimed.result, amount: lost },
      players: Player.replace(aimed.players, presser.earn(lost), robbed),
    };
  });
}

const Steal = strategy("steal", {
  input: TurnSchema,
  output: TurnSchema,
  params: StealParams,
  decide: steal,
});
const Nothing = strategy("nothing", {
  input: TurnSchema,
  output: TurnSchema,
  decide: (turn) => turn,
});
const PowerUps = registry("PowerUps", [Steal, Nothing]);

/** A strategy that works out the next version of several entities at once. */
describe("a strategy that returns changed entities", () => {
  it("moves points from one entity to another, and leaves its input as it was", () => {
    const turn = TurnSchema.parse(createTurn(false));
    if (!turn.ok) throw new Error("The turn is invalid.");

    const after = PowerUps.get({ kind: "steal", percent: 30 }).decide(turn.value);

    expect(after.players.map(({ points }) => points)).toEqual([18, 28]);
    expect(after.result).toEqual({
      targetId: "bob",
      blocked: false,
      amount: 13,
    });
    expect(turn.value.players.map(({ points }) => points)).toEqual([5, 41]);
  });

  it("gives the same answer each time for the same input", () => {
    const turn = createTurn(true);

    expect(Steal.decide(turn, { percent: 30 })).toEqual(Steal.decide(turn, { percent: 30 }));
  });

  function createTurn(hasGuard: boolean) {
    return {
      presserId: "ann",
      players: [
        { id: "ann", points: 5, hasGuard: false },
        { id: "bob", points: 41, hasGuard },
      ],
      result: { targetId: null, blocked: false, amount: 0 },
    };
  }
});
