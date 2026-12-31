import { readPort } from "@guardrayl/core";

export const NameLookup = readPort<{
  nameOf(personId: string): Promise<string>;
}>("NameLookup");
