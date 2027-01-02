import { describe, expect, it } from "vitest";
import { aggregate } from "../domain/aggregates/aggregate";
import { entity } from "../domain/entities/entity";
import { event } from "../domain/events/event";
import { factory } from "../domain/factories/factory";
import { strategy } from "../domain/strategies/strategy";
import { value } from "../domain/values/value";
import { t } from "../schema/t";
import { runExamples, type ExampleRunnable } from "./run-examples";

const OrderPlaced = event("OrderPlaced", t.object({ orderId: t.string() }));
const orderState = t.object({ id: t.string(), status: t.enum(["draft", "placed"]) });

describe("examples of domain definitions", () => {
  it("runs those of an action against its state, events and error", async () => {
    const Order = aggregate("Order", {
      state: orderState,
      errors: { alreadyPlaced: t.object({ orderId: t.string() }) },
      actions: {
        place({ state, emit, fail }) {
          if (state.status === "placed") return fail.alreadyPlaced({ orderId: state.id });
          emit(OrderPlaced.create({ orderId: state.id }));
          return { ...state, status: "placed" };
        },
      },
      examples: {
        place: [
          {
            name: "places a draft",
            given: { id: "o1", status: "draft" },
            expect: {
              state: { id: "o1", status: "placed" },
              events: [OrderPlaced.create({ orderId: "o1" })],
            },
          },
          {
            name: "places only once",
            given: { id: "o1", status: "placed" },
            expect: { error: "alreadyPlaced", data: { orderId: "o1" } },
          },
        ],
      },
    });

    const result = await runExamples({ "ordering.Order": Order });

    expect(result).toEqual({
      ok: true,
      total: 2,
      passed: 2,
      failed: 0,
      failures: [],
      uncoveredErrors: [],
      withoutExamples: [],
    });
  });

  it("passes the input of an action as its arguments", async () => {
    const Counter = aggregate("Counter", {
      state: t.object({ id: t.string(), total: t.int() }),
      errors: {},
      actions: {
        raise: ({ state }, by: number, times: number) => ({
          ...state,
          total: state.total + by * times,
        }),
      },
      examples: {
        raise: [
          {
            name: "raises",
            given: { id: "c1", total: 1 },
            input: [2, 3],
            expect: { state: { id: "c1", total: 7 } },
          },
        ],
      },
    });

    expect(await findProblem(Counter)).toBeUndefined();
  });

  it.each([
    [{ state: { id: "o1", status: "draft" as const } }, "expected state"],
    [{ state: { id: "o1", status: "placed" as const } }, "expected events []"],
    [{ error: "tooLate" as const }, 'expected error "tooLate", but succeeded'],
  ])("fails an action that does something else than %j", async (expected, problem) => {
    const Order = aggregate("Order", {
      state: orderState,
      errors: { tooLate: t.void() },
      actions: {
        place({ state, emit }) {
          emit(OrderPlaced.create({ orderId: state.id }));
          return { ...state, status: "placed" };
        },
      },
      examples: {
        place: [{ name: "places", given: { id: "o1", status: "draft" }, expect: expected }],
      },
    });

    expect(await findProblem(Order)).toContain(problem);
  });

  it("fails an action that breaks an invariant", async () => {
    const Counter = aggregate("Counter", {
      state: t.object({ id: t.string(), total: t.int().min(0) }),
      errors: {},
      actions: { lower: ({ state }) => ({ ...state, total: state.total - 1 }) },
      examples: {
        lower: [
          {
            name: "lowers",
            given: { id: "c1", total: 0 },
            expect: { state: { id: "c1", total: 0 } },
          },
        ],
      },
    });

    expect(await findProblem(Counter)).toContain("threw: Invalid Counter");
  });

  it("names the actions and the errors that no example covers", async () => {
    const Order = aggregate("Order", {
      state: orderState,
      errors: { tooLate: t.void() },
      actions: {
        place: ({ state }) => ({ ...state, status: "placed" }),
        reopen: ({ state, fail }) =>
          state.status === "draft" ? fail.tooLate() : { ...state, status: "draft" },
      },
      derived: { isPlaced: ({ state }) => state.status === "placed" },
      examples: {
        place: [
          {
            name: "places",
            given: { id: "o1", status: "draft" },
            expect: { state: { id: "o1", status: "placed" } },
          },
        ],
      },
    });

    const result = await runExamples({ "ordering.Order": Order });

    expect(result.ok).toBe(true);
    expect(result.withoutExamples).toEqual(["ordering.Order.reopen"]);
    expect(result.uncoveredErrors).toEqual([{ operationName: "ordering.Order", error: "tooLate" }]);
  });

  it("runs those of a factory with its parameters", async () => {
    const Order = aggregate("Order", { state: orderState, errors: {}, actions: {} });
    const ImportedOrder = factory("imported", {
      creates: Order,
      input: t.object({ id: t.string() }),
      params: t.object({ placed: t.boolean() }),
      errors: { noId: t.void() },
      create({ fail, emit }, { id }, { placed }) {
        if (id === "") return fail.noId();
        emit(OrderPlaced.create({ orderId: id }));
        return { id, status: placed ? "placed" : "draft" };
      },
      examples: [
        {
          name: "keeps the status",
          input: { id: "o1" },
          params: { placed: true },
          expect: {
            state: { id: "o1", status: "placed" },
            events: [OrderPlaced.create({ orderId: "o1" })],
          },
        },
        {
          name: "needs an id",
          input: { id: "" },
          params: { placed: true },
          expect: { error: "noId" },
        },
      ],
    });

    const result = await runExamples({ "ordering.ImportedOrder": ImportedOrder });

    expect(result).toMatchObject({ passed: 2, failures: [], uncoveredErrors: [] });
  });

  it("runs those of a strategy with its parameters", async () => {
    const PercentageOff = createPercentageOff(90);

    expect(await findProblem(PercentageOff)).toBeUndefined();
    expect(await findProblem(createPercentageOff(80))).toBe(
      'Example "takes a tenth off" on "definition" expected output 80, but got 90.',
    );
  });

  it("runs those of the methods of a value, also after refine()", async () => {
    const Money = value(
      "Money",
      t.object({ cents: t.int() }),
      {
        add: ({ value: money, create }, cents: number) => create({ cents: money.cents + cents }),
      },
      {
        add: [
          { name: "adds", given: { cents: 1 }, input: [2], expect: { output: { cents: 4 } } },
        ],
      },
    ).refine(({ cents }) => cents >= 0, "Cannot be negative");

    expect(await findProblem(Money)).toBe(
      'Example "adds" on "definition.add" expected output {"cents":4}, but got {"cents":3}.',
    );
  });

  it("runs those of the methods of an entity and of derived functions", async () => {
    const Line = entity(
      "Line",
      t.object({ id: t.string(), quantity: t.int() }),
      { isEmpty: ({ entity: line }) => line.quantity === 0 },
      {
        isEmpty: [
          { name: "is empty at 0", given: { id: "l1", quantity: 0 }, expect: { output: true } },
        ],
      },
    );
    const Order = aggregate("Order", {
      state: orderState,
      errors: {},
      derived: { isPlaced: ({ state }) => state.status === "placed" },
      actions: {},
      examples: {
        isPlaced: [
          { name: "is a draft", given: { id: "o1", status: "draft" }, expect: { output: false } },
        ],
      },
    });

    const result = await runExamples({ Line, Order });

    expect(result).toMatchObject({ passed: 2, failures: [] });
  });

  it("asks for examples of factories and strategies, and not of values and entities", async () => {
    const Order = aggregate("Order", { state: orderState, errors: {}, actions: {} });
    const NewOrder = factory("new", {
      creates: Order,
      input: t.object({ id: t.string() }),
      errors: { noId: t.void() },
      create: (_ctx, { id }) => ({ id, status: "draft" }),
    });
    const Free = strategy("free", { input: t.int(), output: t.int(), decide: () => 0 });
    const Money = value("Money", t.object({ cents: t.int() }), { isZero: () => false });

    const result = await runExamples({ NewOrder, Free, Money });

    expect(result.withoutExamples).toEqual(["NewOrder", "Free"]);
    expect(result.uncoveredErrors).toEqual([]);
  });

  it("rejects an example that the types do not allow", () => {
    aggregate("Counter", {
      state: t.object({ id: t.string(), total: t.int() }),
      errors: {},
      actions: { raise: ({ state }) => ({ ...state, total: state.total + 1 }) },
      // @ts-expect-error there is no such action
      examples: { lower: [] },
    });
    aggregate("Counter", {
      state: t.object({ id: t.string(), total: t.int() }),
      errors: { full: t.void() },
      actions: { raise: ({ state }, by: number) => ({ ...state, total: state.total + by }) },
      examples: {
        raise: [
          // @ts-expect-error raise() needs an argument
          { name: "raises", given: { id: "c1", total: 1 }, expect: { error: "full" } },
          {
            name: "raises",
            given: { id: "c1", total: 1 },
            input: [1],
            // @ts-expect-error there is no such error
            expect: { error: "empty" },
          },
        ],
      },
    });

    expect(() =>
      strategy("free", {
        input: t.int(),
        output: t.int(),
        decide: () => 0,
        examples: [{ name: " ", input: 1, expect: { output: 0 } }],
      }),
    ).toThrow('Strategy "free" has an example without a name.');
  });

  function createPercentageOff(expected: number) {
    return strategy("percentageOff", {
      input: t.int(),
      output: t.int(),
      params: t.object({ percent: t.int() }),
      decide: (total, { percent }) => total - (total * percent) / 100,
      examples: [
        {
          name: "takes a tenth off",
          input: 100,
          params: { percent: 10 },
          expect: { output: expected },
        },
      ],
    });
  }

  async function findProblem(definition: ExampleRunnable): Promise<string | undefined> {
    const { failures } = await runExamples({ definition });
    return failures[0]?.message;
  }
});
