import { readPort } from "@onacea/core";

export const Clock = readPort<{
  now(): Date;
}>("Clock");
