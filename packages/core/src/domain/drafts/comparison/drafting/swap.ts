import type { Draft } from "../../../../index";
import type { Turn } from "../turn";
import { hitRival } from "./hit-rival";
import { findPresser, findRivals } from "./seats";

export function swap(turn: Draft<Turn>): void {
  const presser = findPresser(turn);
  const rivals = findRivals(turn);
  const rival = rivals[Math.floor(turn.roll * rivals.length)]!;
  if (!hitRival(turn, rival)) return;
  const presserPoints = presser.roundPoints;
  presser.setRoundPoints(rival.roundPoints);
  rival.setRoundPoints(presserPoints);
}
