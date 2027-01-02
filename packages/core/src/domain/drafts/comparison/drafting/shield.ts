import type { Draft } from "../../../../index";
import type { Turn } from "../turn";
import { findPresser } from "./seats";

export function shield(turn: Draft<Turn>): void {
  findPresser(turn).giveShield();
}
