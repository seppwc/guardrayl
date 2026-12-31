import { readPort } from "@guardrayl/core";

export const Clock = readPort<{
  now(): Date;
}>("Clock");
