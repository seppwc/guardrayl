import { aggregate, t, type Id, type Infer } from "guardrayl";
import { TicketAnswered } from "./ticket-events.ts";

export const MessageSchema = t.object({
  authorId: t.string(),
  authorName: t.string(),
  body: t.string(),
  sentAt: t.date(),
});

const TicketStateSchema = t.object({
  id: t.id("ticket"),
  requesterId: t.string(),
  subject: t.string(),
  /** An "open" ticket waits for the staff, and an "answered" one for the customer. */
  status: t.enum(["open", "answered", "closed"]),
  messages: t.array(MessageSchema),
});

export type Message = Infer<typeof MessageSchema>;
export type TicketState = Infer<typeof TicketStateSchema>;
export type TicketStatus = TicketState["status"];

const sentAt = new Date("2026-01-01T09:00:00Z");
const fromAda = { authorId: "cus_ada", authorName: "Ada", body: "I cannot log in.", sentAt };
const fromSam = { authorId: "stf_sam", authorName: "Sam", body: "Try again now.", sentAt };
const openTicket: TicketState = {
  id: "tkt_1" as Id<"ticket">,
  requesterId: "cus_ada",
  subject: "Cannot log in",
  status: "open",
  messages: [fromAda],
};

export const Ticket = aggregate("Ticket", {
  state: TicketStateSchema,
  errors: {
    emptyMessage: t.void(),
    ticketClosed: t.void(),
  },
  actions: {
    reply({ state, fail, emit }, message: Message) {
      if (state.status === "closed") return fail.ticketClosed();
      if (message.body.trim() === "") return fail.emptyMessage();
      const messages = [...state.messages, message];
      if (message.authorId === state.requesterId) return { ...state, status: "open", messages };

      const { id: ticketId, requesterId, subject } = state;
      emit(TicketAnswered.create({ ticketId, requesterId, subject }));
      return { ...state, status: "answered", messages };
    },
    close({ state, fail }) {
      if (state.status === "closed") return fail.ticketClosed();
      return { ...state, status: "closed" };
    },
  },
  examples: {
    reply: [
      {
        name: "answers the customer when the staff reply",
        given: openTicket,
        input: [fromSam],
        expect: {
          state: { ...openTicket, status: "answered", messages: [fromAda, fromSam] },
          events: [
            TicketAnswered.create({
              ticketId: openTicket.id,
              requesterId: "cus_ada",
              subject: "Cannot log in",
            }),
          ],
        },
      },
      {
        name: "waits for the staff again when the customer replies",
        given: { ...openTicket, status: "answered" },
        input: [fromAda],
        expect: { state: { ...openTicket, status: "open", messages: [fromAda, fromAda] } },
      },
      {
        name: "takes no reply once it is closed",
        given: { ...openTicket, status: "closed" },
        input: [fromAda],
        expect: { error: "ticketClosed" },
      },
      {
        name: "needs a message",
        given: openTicket,
        input: [{ ...fromAda, body: " " }],
        expect: { error: "emptyMessage" },
      },
    ],
    close: [
      {
        name: "closes an open ticket",
        given: openTicket,
        expect: { state: { ...openTicket, status: "closed" } },
      },
      {
        name: "closes only once",
        given: { ...openTicket, status: "closed" },
        expect: { error: "ticketClosed" },
      },
    ],
  },
});
