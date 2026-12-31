import { readPort } from "@onacea/core";

export const NameLookup = readPort<{
  nameOf(personId: string): Promise<string>;
}>("NameLookup");
