import { adapter } from "@onacea/core";
import { Clock } from "../ports/clock.ts";

export const systemClock = adapter(Clock, { now: () => new Date() });
