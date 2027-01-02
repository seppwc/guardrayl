import { factory, t, type Id } from "guardrayl";
import { TicketOpened } from "./ticket-events.ts";
import { MessageSchema, Ticket } from "./ticket.ts";

const id = "tkt_1" as Id<"ticket">;
const message = {
  authorId: "cus_ada",
  authorName: "Ada",
  body: "It says my password is wrong.",
  sentAt: new Date("2026-01-01T09:00:00Z"),
};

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
  examples: [
    {
      name: "opens a ticket for the author of the first message",
      input: { id, subject: "Cannot log in", message },
      expect: {
        state: {
          id,
          requesterId: "cus_ada",
          subject: "Cannot log in",
          status: "open",
          messages: [message],
        },
        events: [TicketOpened.create({ ticketId: id, subject: "Cannot log in" })],
      },
    },
    {
      name: "needs a subject",
      input: { id, subject: " ", message },
      expect: { error: "emptySubject" },
    },
    {
      name: "needs a message",
      input: { id, subject: "Cannot log in", message: { ...message, body: " " } },
      expect: { error: "emptyMessage" },
    },
  ],
});
