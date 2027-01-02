import { describe, expect, expectTypeOf, it } from "vitest";
import { t } from "../../schema/t";
import { aggregate } from "../aggregates/aggregate";
import { AggregateValidationError } from "../aggregates/invariants";
import { event } from "../events/event";
import { factory, FactoryValidationError } from "./factory";

const PaymentStarted = event("PaymentStarted", t.object({ paymentId: t.string() }));

const CardPayment = aggregate("CardPayment", {
  state: t.object({
    id: t.string(),
    last4: t.string(),
    status: t.enum(["pending", "paid"]),
  }),
  errors: {},
  invariants: [{ check: ({ last4 }) => last4.length === 4, message: "Needs 4 digits." }],
  actions: {},
});

const NewCardPayment = factory("newCardPayment", {
  creates: CardPayment,
  input: t.object({ id: t.string(), last4: t.string() }),
  errors: { noCard: t.object({ paymentId: t.string() }) },
  create({ fail, emit }, { id, last4 }) {
    emit(PaymentStarted.create({ paymentId: id }));
    if (last4 === "") return fail.noCard({ paymentId: id });
    return { id, last4, status: "pending" };
  },
});

const RepeatedPayment = factory("repeated", {
  creates: CardPayment,
  input: t.object({ id: t.string() }),
  params: t.object({ last4: t.string().max(4) }),
  errors: {},
  create: (_ctx, { id }, { last4 }) => ({ id, last4, status: "paid" }),
});

describe("factory()", () => {
  it("creates the aggregate from the state that it returns", () => {
    const created = NewCardPayment.create({ id: "pay_1", last4: "4242" });

    expect(created).toEqual({
      ok: true,
      value: { state: { id: "pay_1", last4: "4242", status: "pending" }, version: 0 },
    });
    expect(created.ok && CardPayment.owns(created.value)).toBe(true);
  });

  it("uses its parameters", () => {
    const { value: payment } = RepeatedPayment.create({ id: "pay_1" }, { last4: "4242" });

    expect(payment.state).toEqual({ id: "pay_1", last4: "4242", status: "paid" });
  });

  it("adds emitted events to the new aggregate", () => {
    const created = NewCardPayment.create({ id: "pay_1", last4: "4242" });

    expect(created.ok && CardPayment.drainEvents(created.value)).toEqual([
      { type: "PaymentStarted", payload: { paymentId: "pay_1" } },
    ]);
  });

  it("returns a declared failure", () => {
    const result = NewCardPayment.create({ id: "pay_1", last4: "" });

    expect(result).toEqual({ ok: false, error: { name: "noCard", data: { paymentId: "pay_1" } } });
  });

  it("leaves the invariants to the aggregate", () => {
    expect(() => NewCardPayment.create({ id: "pay_1", last4: "42" })).toThrow(
      AggregateValidationError,
    );
  });

  it("throws FactoryValidationError when the input or a parameter is invalid", () => {
    expect(() => NewCardPayment.create({ id: 1 as never, last4: "4242" })).toThrow(
      FactoryValidationError,
    );
    expect(() => RepeatedPayment.create({ id: "pay_1" }, { last4: "42424" })).toThrow(
      /^Invalid params of repeated: last4: /,
    );
  });

  it("types what it needs, what it creates, and how it can fail", () => {
    const created = NewCardPayment.create({ id: "pay_1", last4: "4242" });
    const repeated = RepeatedPayment.create({ id: "pay_1" }, { last4: "4242" });

    expectTypeOf(created.ok).toEqualTypeOf<boolean>();
    expectTypeOf<Extract<typeof created, { ok: false }>["error"]["name"]>().toEqualTypeOf<"noCard">();
    expectTypeOf(repeated.ok).toEqualTypeOf<true>();
    expectTypeOf(repeated.value.state.last4).toEqualTypeOf<string>();
    expectTypeOf(RepeatedPayment.create).parameters.toEqualTypeOf<[{ id: string }, { last4: string }]>();
  });

  it("rejects a state that the aggregate does not have", () => {
    factory("wrong", {
      creates: CardPayment,
      input: t.object({ id: t.string() }),
      errors: {},
      // @ts-expect-error the status cannot be "sent"
      create: (_ctx, { id }) => ({ id, last4: "4242", status: "sent" }),
    });
  });
});
