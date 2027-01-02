import { Player, type Turn } from "../turn";
import { hitRival } from "./hit-rival";
import { findPresser, findRivals } from "./seats";

export function swap(turn: Turn): Turn {
  const presser = findPresser(turn);
  const rivals = findRivals(turn);
  const rival = rivals[Math.floor(turn.roll * rivals.length)]!;
  return hitRival(turn, rival, (aimed) => ({
    ...aimed,
    players: Player.replace(
      Player.replace(aimed.players, presser.setRoundPoints(rival.roundPoints)),
      rival.setRoundPoints(presser.roundPoints),
    ),
  }));
}
