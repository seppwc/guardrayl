import { strategy } from "../../../../index";
import { TurnSchema } from "../turn";
import { shield } from "./shield";
import { steal, StealParams } from "./steal";
import { swap } from "./swap";

export const Effect = strategy("Effect", {
  changes: TurnSchema,
  params: { steal: StealParams },
  variants: { shield, swap, steal },
});
