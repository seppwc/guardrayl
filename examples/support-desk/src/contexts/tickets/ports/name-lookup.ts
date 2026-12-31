import { readPort } from "guardrayl";

export const NameLookup = readPort<{
  nameOf(personId: string): Promise<string>;
}>("NameLookup");
