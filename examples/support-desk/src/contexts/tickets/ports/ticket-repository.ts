import { repository } from "guardrayl";
import { Ticket } from "../domain/ticket.ts";

export const TicketRepository = repository(Ticket);
