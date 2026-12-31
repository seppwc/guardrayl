import { readPort } from "guardrayl";

export const Clock = readPort<{
  now(): Date;
}>("Clock");
