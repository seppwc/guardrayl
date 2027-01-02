import {
  aggregate,
  entity,
  event,
  factory,
  registry,
  strategy,
  t,
  value,
  type Id,
  type Fail,
} from "guardrayl";
export const Money = value(
  "Money",
  t.object({ cents: t.int().min(0), currency: t.enum(["EUR", "USD"]) }),
  {
    add: ({ value: money, create }, cents: number) =>
      create({ ...money, cents: money.cents + cents }),
  },
).refine((money) => money.cents < 1_000_000, { error: "tooMuch" });
export const Email = value("Email", t.string().format("email"));
export const Line = entity(
  "Line",
  t.object({ id: t.id("line"), price: Money, note: t.optional(t.string()) }),
  {
    isFree: ({ entity: line }) => line.price.cents === 0,
    rename: ({ update }, note: string) => update({ note }),
    clearNote: ({ entity: line, update }) => ({ line: update({ note: "" }), note: line.note }),
  },
);
export const Placed = event("Placed", t.object({ orderId: t.id("order"), at: t.date() }));
export const Order = aggregate("Order", {
  state: t.object({
    id: t.id("order"),
    lines: Line.list,
    status: t.enum(["open", "placed"]),
    by: t.nullable(t.string()),
  }),
  errors: { empty: t.void(), already: t.object({ orderId: t.id("order") }) },
  derived: { isOpen: ({ state }) => state.status === "open" },
  actions: {
    place({ state, fail, emit }, at: Date) {
      if (state.lines.length === 0) return fail.empty();
      if (state.status !== "open") return fail.already({ orderId: state.id });
      emit(Placed.create({ orderId: state.id, at }));
      return { ...state, status: "placed" };
    },
    rename: ({ state }, by: string) => ({ ...state, by }),
  },
});
export const NewOrder = factory("newOrder", {
  creates: Order,
  input: t.object({ id: t.id("order") }),
  params: t.object({ count: t.int() }),
  errors: { noLines: t.void() },
  create({ fail }, { id }, { count }) {
    if (count === 0) return fail.noLines();
    return { id, lines: [], status: "open", by: null };
  },
});
export const Orderings = registry("Orderings", [NewOrder]);
export const FixedDiscount = strategy("fixed", {
  input: Money,
  output: Money,
  params: t.object({ off: t.int() }),
  decide: ({ cents, currency }, { off }) => ({ cents: cents - off, currency }),
});
export const NoDiscount = strategy("none", {
  input: Money,
  output: Money,
  decide: (price) => price,
});
export const Discounts = registry("Discounts", [FixedDiscount, NoDiscount]);
export function findNone(count: number, fail: Fail<{ none: ReturnType<typeof t.void> }>) {
  return count === 0 ? fail.none() : null;
}
export const placedOrder = Order.create({
  id: "o" as Id<"order">,
  lines: [],
  status: "open",
  by: null,
});
export const placedResult = placedOrder.place(new Date());
export const money = Money.create({ cents: 1, currency: "EUR" });
export const triedMoney = Money.tryCreate({ cents: 1, currency: "EUR" });
export const line = Line.create({ id: "l" as Id<"line">, price: money, note: undefined });
export const placedEvent = Placed.create({ orderId: "o" as Id<"order">, at: new Date() });
