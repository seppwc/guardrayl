import { describe, expect, expectTypeOf, it } from "vitest";
import { t, type Infer, type Schema } from "../../schema/t";
import { aggregate } from "../aggregates/aggregate";
import { value } from "../values/value";
import { strategy, StrategyValidationError } from "./strategy";

const Money = value("Money", t.object({ amountCents: t.int().min(0) }), {
  isAtLeast: ({ value: money }, amountCents: number) => money.amountCents >= amountCents,
});

const ShippingCost = strategy("ShippingCost", {
  input: t.object({ total: Money }),
  output: Money,
  variants: {
    flatRate: () => ({ amountCents: 500 }),
    freeAboveFifty: ({ total }) => ({
      amountCents: total.isAtLeast(5000) ? 0 : 500,
    }),
  },
});

const Discount = strategy("Discount", {
  input: t.object({ cents: t.int() }),
  output: t.int(),
  params: { percentage: t.object({ percent: t.int().min(1).max(100) }) },
  variants: {
    percentage: ({ cents }, { percent }) => Math.round((cents * (100 - percent)) / 100),
    none: ({ cents }) => cents,
  },
});

describe("strategy()", () => {
  it("answers the same question differently for each variant", () => {
    const input = { total: { amountCents: 6000 } };

    expect(ShippingCost.flatRate(input)).toEqual({ amountCents: 500 });
    expect(ShippingCost.freeAboveFifty(input)).toEqual({ amountCents: 0 });
  });

  it("uses the variant whose name is stored in an aggregate", () => {
    const Customer = aggregate("Customer", {
      state: t.object({ id: t.string(), shipping: ShippingCost.variant }),
      errors: {},
      actions: {},
    });
    const customer = Customer.rehydrate({ id: "cus_1", shipping: "freeAboveFifty" }, 1);

    const cost = ShippingCost.use(customer.state.shipping, {
      total: { amountCents: 6000 },
    });

    expect(cost).toEqual({ amountCents: 0 });
  });

  it("accepts only the names of its variants", () => {
    expect(ShippingCost.variant.parse("flatRate")).toEqual({
      ok: true,
      value: "flatRate",
    });
    expect(ShippingCost.variant.parse("flatrate").ok).toBe(false);
  });

  it.each(["flatrate", "toString"])("throws when asked to use the unknown variant %s", (name) => {
    expect(() => ShippingCost.use(name as "flatRate", { total: { amountCents: 1 } })).toThrow(
      `Strategy "ShippingCost" has no variant "${name}"`,
    );
  });

  it("throws StrategyValidationError when the input is invalid", () => {
    expect(() => ShippingCost.flatRate({ total: { amountCents: -1 } })).toThrow(
      StrategyValidationError,
    );
  });

  it("throws StrategyValidationError when a variant returns an invalid output", () => {
    const Fee = strategy("Fee", {
      input: t.object({}),
      output: t.int().min(0),
      variants: { broken: () => -1 },
    });

    expect(() => Fee.broken({})).toThrow(/^Invalid output of Fee: /);
  });

  it("rejects a strategy without variants", () => {
    expect(() => strategy("Empty", { input: t.object({}), output: t.int(), variants: {} })).toThrow(
      'Strategy "Empty" needs at least one variant.',
    );
  });

  it.each(["name", "variant", "use"])("rejects a variant named %s", (variantName) => {
    const define = () =>
      strategy("Bad", {
        input: t.object({}),
        output: t.int(),
        variants: { [variantName]: () => 1 },
      });

    expect(define).toThrow(`Strategy "Bad" cannot define reserved variant "${variantName}"`);
  });

  it("gives a variant its own parameters, also when its name is picked at run time", () => {
    const halfOff = { kind: "percentage", percent: 50 } as const;

    expect(Discount.percentage({ cents: 900 }, { percent: 10 })).toBe(810);
    expect(Discount.use(halfOff, { cents: 900 })).toBe(450);
    expect(Discount.use({ kind: "none" }, { cents: 900 })).toBe(900);
    expect(Discount.none({ cents: 900 })).toBe(900);
  });

  it("stores a variant together with its parameters", () => {
    const Customer = aggregate("Customer", {
      state: t.object({ id: t.string(), discount: Discount.variant }),
      errors: {},
      actions: {},
    });
    const stored = {
      id: "cus_1",
      discount: { kind: "percentage", percent: 10 },
    };

    const customer = Customer.rehydrate(JSON.parse(JSON.stringify(stored)), 1);

    expect(customer.state).toEqual(stored);
    expect(Discount.use(customer.state.discount, { cents: 900 })).toBe(810);
  });

  it("describes its variants and their parameters as a union", () => {
    expect(Discount.variant.toIr()).toEqual({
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
        {
          kind: "object",
          fields: { kind: { kind: "literal", value: "none" } },
        },
      ],
    });
  });

  it("throws StrategyValidationError when a parameter is invalid", () => {
    expect(() => Discount.percentage({ cents: 900 }, { percent: 0 })).toThrow(
      /^Invalid params of Discount: /,
    );
  });

  it("requires the parameters of the variant that is picked", () => {
    // @ts-expect-error a percentage needs its percent
    expect(() => Discount.use({ kind: "percentage" }, { cents: 900 })).toThrow(
      StrategyValidationError,
    );
  });

  it.each([
    {
      params: { precentage: t.object({}) },
      message: 'Strategy "Bad" has parameters for the unknown variant "precentage"',
    },
    {
      params: { percentage: t.object({ kind: t.string() }) },
      message: 'Variant "percentage" of "Bad" cannot have a parameter named "kind".',
    },
    {
      params: { percentage: t.record(t.int()) },
      message: 'Variant "percentage" of "Bad" needs a t.object() schema for its parameters.',
    },
  ] as { params: Record<string, Schema<object>>; message: string }[])(
    "rejects a definition: $message",
    ({ params, message }) => {
      const define = () =>
        strategy("Bad", {
          input: t.object({}),
          output: t.int(),
          params,
          variants: { percentage: () => 1 },
        });

      expect(define).toThrow(message);
    },
  );

  it("types the variant names, the input, and the output", () => {
    const cost = ShippingCost.flatRate({ total: { amountCents: 1 } });

    expectTypeOf<Infer<typeof ShippingCost.variant>>().toEqualTypeOf<
      "flatRate" | "freeAboveFifty"
    >();
    expectTypeOf(cost.isAtLeast(1)).toEqualTypeOf<boolean>();
    // @ts-expect-error "flatrate" is not a variant.
    expectTypeOf(ShippingCost.use).toBeCallableWith("flatrate", {
      total: { amountCents: 1 },
    });
  });
});
