import type { Turn, TurnPlayer } from "../turn";

export function findPresser({ players, presserId }: Turn): TurnPlayer {
  return players.find(({ id }) => id === presserId)!;
}

export function findRivals({ players, presserId }: Turn): TurnPlayer[] {
  return players.filter(({ id }) => id !== presserId);
}
