import { Player, richestOf, type Turn } from "../turn";
import { hitRival } from "./hit-rival";
import { findPresser, findRivals } from "./seats";

export function steal(turn: Turn): Turn {
  const presser = findPresser(turn);
  const rival = richestOf(findRivals(turn));
  return hitRival(turn, rival, (aimed) => {
    const amount = Math.ceil((rival.roundPoints * turn.result.percent) / 100);
    return {
      ...aimed,
      result: { ...aimed.result, amount },
      players: Player.replace(
        Player.replace(aimed.players, presser.earn(amount)),
        rival.setRoundPoints(rival.roundPoints - amount),
      ),
    };
  });
}
