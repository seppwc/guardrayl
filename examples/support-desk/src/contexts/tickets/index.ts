import { contract } from "guardrayl";
import { TicketAnswered, TicketOpened } from "./events.ts";

export const Tickets = contract("tickets", {
  events: { TicketAnswered, TicketOpened },
});
