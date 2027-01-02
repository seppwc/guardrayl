import { Player, type Turn, type TurnPlayer } from "../turn";

/** Aims at a rival, whose guard can stop the hit. */
export function hitRival(turn: Turn, rival: TurnPlayer, hit: (turn: Turn) => Turn): Turn {
  const blocked = rival.hasGuard;
  const aimed = { ...turn, result: { ...turn.result, targetId: rival.id, blocked } };
  if (!blocked) return hit(aimed);
  return { ...aimed, players: Player.replace(aimed.players, rival.dropGuard()) };
}
