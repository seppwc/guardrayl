import { readPort, type Id } from "guardrayl";

export const TicketIdGenerator = readPort<{
  next(): Id<"ticket">;
}>("TicketIdGenerator");
