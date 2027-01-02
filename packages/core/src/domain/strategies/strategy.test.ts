import { describe, expect, expectTypeOf, it } from "vitest";
import { t } from "../../schema/t";
import { value } from "../values/value";
import { strategy, StrategyValidationError } from "./strategy";

const Money = value("Money", t.object({ amountCents: t.int().min(0) }), {
  isAtLeast: ({ value: money }, amountCents: number) => money.amountCents >= amountCents,
});

const FreeAbove = strategy("freeAbove", {
  input: t.object({ total: Money }),
  output: Money,
  params: t.object({ fromCents: t.int().min(0) }),
  decide: ({ total }, { fromCents }) => ({ amountCents: total.isAtLeast(fromCents) ? 0 : 500 }),
});

describe("strategy()", () => {
  it("decides from its input and its parameters", () => {
    const input = { total: { amountCents: 6000 } };

    expect(FreeAbove.decide(input, { fromCents: 5000 })).toEqual({ amountCents: 0 });
    expect(FreeAbove.decide(input, { fromCents: 7000 })).toEqual({ amountCents: 500 });
  });

  it("needs only its input without parameters", () => {
    const Half = strategy("half", {
      input: t.int(),
      output: t.int(),
      decide: (cents) => Math.round(cents / 2),
    });

    expect(Half.decide(900)).toBe(450);
    expectTypeOf(Half.decide).parameters.toEqualTypeOf<[number]>();
  });

  it("returns what its output schema makes, such as a value with its methods", () => {
    const cost = FreeAbove.decide({ total: { amountCents: 1 } }, { fromCents: 2 });

    expect(cost.isAtLeast(500)).toBe(true);
    expect(Object.isFrozen(cost)).toBe(true);
  });

  it("throws StrategyValidationError when the input is invalid", () => {
    expect(() => FreeAbove.decide({ total: { amountCents: -1 } }, { fromCents: 1 })).toThrow(
      StrategyValidationError,
    );
  });

  it("throws StrategyValidationError when a parameter is invalid or missing", () => {
    const input = { total: { amountCents: 1 } };

    expect(() => FreeAbove.decide(input, { fromCents: -1 })).toThrow(
      /^Invalid params of freeAbove: /,
    );
    // @ts-expect-error it needs its parameters
    expect(() => FreeAbove.decide(input)).toThrow(/^Invalid params of freeAbove: /);
  });

  it("throws StrategyValidationError when it decides an invalid output", () => {
    const Broken = strategy("broken", {
      input: t.object({}),
      output: t.int().min(0),
      decide: () => -1,
    });

    expect(() => Broken.decide({})).toThrow(/^Invalid output of broken: /);
  });
});
