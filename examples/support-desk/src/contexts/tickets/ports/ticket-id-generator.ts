import { readPort, type Id } from "@guardrayl/core";

export const TicketIdGenerator = readPort<{
  next(): Id<"ticket">;
}>("TicketIdGenerator");
