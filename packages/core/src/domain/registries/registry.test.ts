import { describe, expect, expectTypeOf, it } from "vitest";
import { t, type Infer, type Schema } from "../../schema/t";
import { aggregate } from "../aggregates/aggregate";
import { factory } from "../factories/factory";
import { strategy } from "../strategies/strategy";
import { registry, RegistryValidationError } from "./registry";

const Order = t.object({ cents: t.int() });

const Percentage = strategy("percentage", {
  input: Order,
  output: t.int(),
  params: t.object({ percent: t.int().min(1).max(100) }),
  decide: ({ cents }, { percent }) => Math.round((cents * (100 - percent)) / 100),
});
const NoDiscount = strategy("none", {
  input: Order,
  output: t.int(),
  decide: ({ cents }) => cents,
});
const Discounts = registry("Discounts", [Percentage, NoDiscount]);

describe("registry()", () => {
  it("gives the strategy that is picked, with its parameters filled in", () => {
    const halfOff = Discounts.get({ kind: "percentage", percent: 50 });
    const noDiscount = Discounts.get({ kind: "none" });

    expect(halfOff.name).toBe("percentage");
    expect(halfOff.decide({ cents: 900 })).toBe(450);
    expect(noDiscount.decide({ cents: 900 })).toBe(900);
  });

  it("gives the strategy for a choice that an aggregate has stored", () => {
    const Customer = aggregate("Customer", {
      state: t.object({ id: t.string(), discount: Discounts.choice }),
      errors: {},
      actions: {},
    });
    const stored = { id: "cus_1", discount: { kind: "percentage", percent: 10 } };

    const customer = Customer.rehydrate(JSON.parse(JSON.stringify(stored)), 1);

    expect(customer.state).toEqual(stored);
    expect(Discounts.get(customer.state.discount).decide({ cents: 900 })).toBe(810);
  });

  it.each([{ kind: "percent" }, { kind: "toString" }, { kind: "percentage" }])(
    "rejects the choice %o",
    (choice) => {
      expect(Discounts.choice.parse(choice).ok).toBe(false);
      expect(() => Discounts.get(choice as { kind: "none" })).toThrow(
        RegistryValidationError,
      );
    },
  );

  it("describes its choice as a union", () => {
    expect(Discounts.choice.toIr()).toEqual({
      kind: "union",
      discriminator: "kind",
      options: [
        {
          kind: "object",
          fields: {
            kind: { kind: "literal", value: "percentage" },
            percent: { kind: "int", min: 1, max: 100 },
          },
        },
        { kind: "object", fields: { kind: { kind: "literal", value: "none" } } },
      ],
    });
  });

  it("rejects an empty list, and two strategies with the same name", () => {
    expect(() => registry("Empty", [] as never)).toThrow(
      'Registry "Empty" needs at least one strategy or factory.',
    );
    expect(() => registry("Twice", [NoDiscount, NoDiscount])).toThrow(
      'Registry "Twice" lists more than one "none".',
    );
  });

  it.each([
    {
      params: t.object({ kind: t.string() }),
      message: '"odd" in registry "Bad" cannot have a parameter named "kind".',
    },
    {
      params: t.record(t.int()),
      message: '"odd" in registry "Bad" needs a t.object() schema for its parameters.',
    },
  ] as { params: Schema<object>; message: string }[])(
    "rejects a strategy: $message",
    ({ params, message }) => {
      const Odd = strategy("odd", { input: Order, output: t.int(), params, decide: () => 1 });

      expect(() => registry("Bad", [Odd])).toThrow(message);
    },
  );

  it("accepts only strategies that can replace each other", () => {
    const OtherInput = strategy("otherInput", {
      input: t.object({ weight: t.int() }),
      output: t.int(),
      decide: ({ weight }) => weight,
    });
    const OtherOutput = strategy("otherOutput", {
      input: Order,
      output: t.string(),
      decide: () => "free",
    });

    // @ts-expect-error it needs a weight, which the others do not
    registry("Mixed", [NoDiscount, OtherInput]);
    // @ts-expect-error it decides a string, and the others a number
    registry("Mixed", [NoDiscount, OtherOutput]);
  });

  it("types the choice, and the input and output of what it gives", () => {
    const discount = Discounts.get({ kind: "none" });

    expectTypeOf<Infer<typeof Discounts.choice>["kind"]>().toEqualTypeOf<"percentage" | "none">();
    expectTypeOf(discount.decide).toEqualTypeOf<(input: { cents: number }) => number>();
    // @ts-expect-error a percentage needs its percent
    expect(() => Discounts.get({ kind: "percentage" })).toThrow(RegistryValidationError);
  });

  describe("with factories", () => {
    const Membership = aggregate("Membership", {
      state: t.object({ id: t.string(), daysLeft: t.int(), paid: t.boolean() }),
      errors: {},
      actions: {},
    });
    const TrialMembership = factory("trial", {
      creates: Membership,
      input: t.object({ id: t.string() }),
      params: t.object({ days: t.int() }),
      errors: { tooLong: t.void() },
      create: ({ fail }, { id }, { days }) =>
        days > 30 ? fail.tooLong() : { id, daysLeft: days, paid: false },
    });
    const PaidMembership = factory("paid", {
      creates: Membership,
      input: t.object({ id: t.string() }),
      errors: {},
      create: (_ctx, { id }) => ({ id, daysLeft: 365, paid: true }),
    });
    const Memberships = registry("Memberships", [TrialMembership, PaidMembership]);

    it("gives the factory that is picked, with its parameters filled in", () => {
      const trial = Memberships.get({ kind: "trial", days: 14 }).create({ id: "mem_1" });
      const tooLong = Memberships.get({ kind: "trial", days: 31 }).create({ id: "mem_1" });
      const paid = Memberships.get({ kind: "paid" }).create({ id: "mem_2" });

      expect(trial.ok && trial.value.state).toEqual({ id: "mem_1", daysLeft: 14, paid: false });
      expect(tooLong).toMatchObject({ ok: false, error: { name: "tooLong" } });
      expect(paid.ok && paid.value.state.daysLeft).toBe(365);
      expectTypeOf<Extract<typeof paid, { ok: false }>["error"]["name"]>().toEqualTypeOf<"tooLong">();
    });

    it("accepts only factories that create the same aggregate, and no strategies", () => {
      const Invoice = aggregate("Invoice", {
        state: t.object({ id: t.string() }),
        errors: {},
        actions: {},
      });
      const NewInvoice = factory("newInvoice", {
        creates: Invoice,
        input: t.object({ id: t.string() }),
        errors: {},
        create: (_ctx, { id }) => ({ id }),
      });

      // @ts-expect-error one repository cannot save both kinds
      registry("Mixed", [PaidMembership, NewInvoice]);
      // @ts-expect-error a strategy has no create()
      registry("Mixed", [PaidMembership, NoDiscount]);
    });
  });
});
