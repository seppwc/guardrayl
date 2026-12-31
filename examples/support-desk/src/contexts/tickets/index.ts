import { contract } from "@onacea/core";
import { TicketAnswered, TicketOpened } from "./events.ts";

export const Tickets = contract("tickets", {
  events: { TicketAnswered, TicketOpened },
});
