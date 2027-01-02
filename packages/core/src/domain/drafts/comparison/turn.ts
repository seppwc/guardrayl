import { entity, t, value, type Infer } from "../../../index";

export const HiddenCounter = value(
  "HiddenCounter",
  t.object({ count: t.int().min(0), limit: t.int().min(1) }),
  {
    add: ({ value: counter, create }, risk: number) =>
      create({ ...counter, count: counter.count + risk }),
  },
);

const PlayerSchema = t.object({
  id: t.string(),
  roundPoints: t.int().min(0),
  hasShield: t.boolean(),
  hasGuard: t.boolean(),
});

export const Player = entity("Player", PlayerSchema, {
  earn: ({ entity: player, update }, points: number) =>
    update({ roundPoints: player.roundPoints + points }),
  setRoundPoints: ({ update }, roundPoints: number) => update({ roundPoints }),
  giveShield: ({ update }) => update({ hasShield: true }),
  dropGuard: ({ update }) => update({ hasGuard: false }),

  /** Takes away up to this many points. Returns how many were really lost. Only for a draft. */
  lose({ entity: player, update }, points: number): number {
    const lost = Math.min(points, player.roundPoints);
    update({ roundPoints: player.roundPoints - lost });
    return lost;
  },
  /** Uses up the guard. Returns false if there was none. Only for a draft. */
  useGuard({ entity: player, update }): boolean {
    update({ hasGuard: false });
    return player.hasGuard;
  },
});

export const TurnSchema = t.object({
  presserId: t.string(),
  players: Player.list,
  counter: HiddenCounter,
  /** From 0 up to 1, for the effects that need chance. */
  roll: t.number(),
  result: t.object({
    targetId: t.nullable(t.string()),
    blocked: t.boolean(),
    amount: t.int(),
    percent: t.int(),
  }),
});

export type Turn = Infer<typeof TurnSchema>;
export type TurnPlayer = Infer<typeof Player>;

/** The one of these players who has the most round points, and the first one if tied. */
export function richestOf<P extends { readonly roundPoints: number }>(players: readonly P[]): P {
  return players.reduce((best, player) => (player.roundPoints > best.roundPoints ? player : best));
}
