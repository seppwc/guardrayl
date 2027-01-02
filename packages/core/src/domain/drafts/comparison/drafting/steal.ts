import { t, type Draft, type Infer } from "../../../../index";
import { richestOf, type Turn } from "../turn";
import { hitRival } from "./hit-rival";
import { findPresser, findRivals } from "./seats";

export const StealParams = t.object({ percent: t.int().min(0).max(100) });

export function steal(turn: Draft<Turn>, { percent }: Infer<typeof StealParams>): void {
  const rival = richestOf(findRivals(turn));
  turn.result.percent = percent;
  if (!hitRival(turn, rival)) return;
  turn.result.amount = rival.lose(Math.ceil((rival.roundPoints * percent) / 100));
  findPresser(turn).earn(turn.result.amount);
}
