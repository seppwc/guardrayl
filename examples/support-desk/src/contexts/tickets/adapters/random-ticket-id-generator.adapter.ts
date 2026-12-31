import { randomUUID } from "node:crypto";
import { adapter, type Id } from "guardrayl";
import { TicketIdGenerator } from "../ports/ticket-id-generator.ts";

export const randomTicketIdGenerator = adapter(TicketIdGenerator, {
  next: () => `tkt_${randomUUID()}` as Id<"ticket">,
});
