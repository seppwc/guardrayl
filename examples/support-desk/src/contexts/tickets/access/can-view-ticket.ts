import { guard, t, type Id } from "guardrayl";
import type { TicketState } from "../domain/ticket.ts";
import { TicketLookup } from "../ports/ticket-lookup.ts";
import { roles } from "~/access/roles.ts";

const ticketId = "tkt_1" as Id<"ticket">;
const ticket: TicketState = {
  id: ticketId,
  requesterId: "cus_ada",
  subject: "Cannot log in",
  status: "open",
  messages: [],
};

/** Staff see every ticket. Customers see their own, and cannot tell that others exist. */
export const canViewTicket = guard({
  access: roles.any("customer", "staff"),
  input: t.object({ ticketId: t.id("ticket") }),
  uses: { ticketLookup: TicketLookup.pick("findById") },
  async check({ actor, input, uses, deny }) {
    const ticket = await uses.ticketLookup.findById(input.ticketId);
    const isStaff = actor.role === "staff";
    if (!ticket || (!isStaff && ticket.requesterId !== actor.id)) return deny.notFound();
    return { ticket, isStaff };
  },
  examples: [
    {
      name: "shows customers their own ticket",
      actor: { id: "cus_ada", role: "customer" },
      input: { ticketId },
      given: { ticketLookup: { findById: ticket } },
      expect: { resource: { ticket, isStaff: false } },
    },
    {
      name: "shows the staff every ticket",
      actor: { id: "stf_sam", role: "staff" },
      input: { ticketId },
      given: { ticketLookup: { findById: ticket } },
      expect: { resource: { ticket, isStaff: true } },
    },
    {
      name: "hides the tickets of other customers",
      actor: { id: "cus_bob", role: "customer" },
      input: { ticketId },
      given: { ticketLookup: { findById: ticket } },
      expect: { error: "notFound" },
    },
  ],
});
