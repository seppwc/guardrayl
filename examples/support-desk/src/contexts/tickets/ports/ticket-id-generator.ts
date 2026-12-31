import { readPort, type Id } from "@onacea/core";

export const TicketIdGenerator = readPort<{
  next(): Id<"ticket">;
}>("TicketIdGenerator");
