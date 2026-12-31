import { contract } from "@guardrayl/core";
import { TicketAnswered, TicketOpened } from "./events.ts";

export const Tickets = contract("tickets", {
  events: { TicketAnswered, TicketOpened },
});
