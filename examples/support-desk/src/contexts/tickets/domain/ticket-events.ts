import { event, t } from "@guardrayl/core";

export const TicketOpened = event(
  "TicketOpened",
  t.object({ ticketId: t.id("ticket"), subject: t.string() }),
);

export const TicketAnswered = event(
  "TicketAnswered",
  t.object({ ticketId: t.id("ticket"), requesterId: t.string(), subject: t.string() }),
);
