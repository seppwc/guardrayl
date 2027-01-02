import { strategy } from "../../../../index";
import { TurnSchema } from "../turn";
import { shield } from "./shield";
import { steal } from "./steal";
import { swap } from "./swap";

/** Works in guardrayl 0.2.0. Steal reads its percentage from the turn, which every effect gets. */
export const Effect = strategy("Effect", {
  input: TurnSchema,
  output: TurnSchema,
  variants: { shield, swap, steal },
});
