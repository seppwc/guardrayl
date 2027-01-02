import { Player, type Turn } from "../turn";
import { findPresser } from "./seats";

export function shield(turn: Turn): Turn {
  return { ...turn, players: Player.replace(turn.players, findPresser(turn).giveShield()) };
}
