import { factory, t } from "guardrayl";
import { TicketOpened } from "./ticket-events.ts";
import { MessageSchema, Ticket } from "./ticket.ts";

export const NewTicket = factory("newTicket", {
  creates: Ticket,
  /** The author of the first message is the customer who asks. */
  input: t.object({ id: t.id("ticket"), subject: t.string(), message: MessageSchema }),
  errors: {
    emptySubject: t.void(),
    emptyMessage: t.void(),
  },
  create({ fail, emit }, { id, subject, message }) {
    if (subject.trim() === "") return fail.emptySubject();
    if (message.body.trim() === "") return fail.emptyMessage();
    emit(TicketOpened.create({ ticketId: id, subject }));
    return {
      id,
      requesterId: message.authorId,
      subject,
      status: "open",
      messages: [message],
    };
  },
});
