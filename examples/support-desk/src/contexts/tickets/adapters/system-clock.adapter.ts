import { adapter } from "@guardrayl/core";
import { Clock } from "../ports/clock.ts";

export const systemClock = adapter(Clock, { now: () => new Date() });
