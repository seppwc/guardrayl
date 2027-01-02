import type { Draft } from "../../../../index";
import type { Turn, TurnPlayer } from "../turn";

export function findPresser({ players, presserId }: Draft<Turn>): Draft<TurnPlayer> {
  return players.find(({ id }) => id === presserId)!;
}

export function findRivals({ players, presserId }: Draft<Turn>): Draft<TurnPlayer>[] {
  return players.filter(({ id }) => id !== presserId);
}
