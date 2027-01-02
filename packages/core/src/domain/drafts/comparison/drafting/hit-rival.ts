import type { Draft } from "../../../../index";
import type { Turn, TurnPlayer } from "../turn";

/** Aims at a rival. Returns false if their guard stopped the hit. */
export function hitRival({ result }: Draft<Turn>, rival: Draft<TurnPlayer>): boolean {
  result.targetId = rival.id;
  result.blocked = rival.useGuard();
  return !result.blocked;
}
