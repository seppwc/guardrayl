import { describe, expect, it } from "vitest";
import { Effect as DraftingEffect } from "./drafting/effect";
import { Effect as ReturningEffect } from "./returning/effect";
import type { Turn } from "./turn";

type TurnInput = Parameters<typeof DraftingEffect.use>[1];

const ways = [
  {
    way: "returning a new turn",
    shield: (turn: TurnInput): Turn => ReturningEffect.shield(turn),
    swap: (turn: TurnInput): Turn => ReturningEffect.swap(turn),
    steal: (turn: TurnInput, percent: number): Turn =>
      ReturningEffect.steal({ ...turn, result: { ...turn.result, percent } }),
  },
  {
    way: "changing a draft",
    shield: (turn: TurnInput): Turn => DraftingEffect.use({ kind: "shield" }, turn),
    swap: (turn: TurnInput): Turn => DraftingEffect.use({ kind: "swap" }, turn),
    steal: (turn: TurnInput, percent: number): Turn =>
      DraftingEffect.use({ kind: "steal", percent }, turn),
  },
];

describe.each(ways)("effects written by $way", ({ shield, swap, steal }) => {
  it("gives only the presser a shield", () => {
    const after = shield(createTurn({ ann: 5, bob: 40 }));

    expect(after.players.map(({ id, hasShield }) => [id, hasShield])).toEqual([
      ["ann", true],
      ["bob", false],
      ["cat", false],
    ]);
  });

  it("swaps round points with the rival that the roll picks", () => {
    const after = swap({ ...createTurn({ ann: 5, bob: 40 }), roll: 0 });

    expect(pointsOf(after)).toEqual({ ann: 40, bob: 5, cat: 0 });
    expect(after.result.targetId).toBe("bob");
  });

  it("steals a percentage from the richest rival, rounded up", () => {
    const after = steal(createTurn({ ann: 5, bob: 41 }), 30);

    expect(pointsOf(after)).toEqual({ ann: 18, bob: 28, cat: 0 });
    expect(after.result).toEqual({ targetId: "bob", blocked: false, amount: 13, percent: 30 });
  });

  it("uses up the guard of a rival instead of hitting them", () => {
    const guarded = createTurn({ ann: 5, bob: 40 }, "bob");

    const after = steal(guarded, 30);

    expect(pointsOf(after)).toEqual({ ann: 5, bob: 40, cat: 0 });
    expect(after.players.some(({ hasGuard }) => hasGuard)).toBe(false);
    expect(after.result.blocked).toBe(true);
  });

  function createTurn(points: { ann: number; bob: number }, guardedId?: string): TurnInput {
    const seats = [
      { id: "ann", roundPoints: points.ann },
      { id: "bob", roundPoints: points.bob },
      { id: "cat", roundPoints: 0 },
    ];
    return {
      presserId: "ann",
      players: seats.map((seat) => ({ ...seat, hasShield: false, hasGuard: seat.id === guardedId })),
      counter: { count: 2, limit: 9 },
      roll: 0,
      result: { targetId: null, blocked: false, amount: 0, percent: 0 },
    };
  }

  function pointsOf(turn: Turn): Record<string, number> {
    return Object.fromEntries(turn.players.map(({ id, roundPoints }) => [id, roundPoints]));
  }
});
