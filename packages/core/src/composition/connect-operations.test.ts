import { describe, expect, it } from "vitest";
import { adapter, aggregate, app, command, defineRoles, event, repository, subscriber, t } from "../index";
import { connectOperations } from "../runtime/index";

const OrderPlaced = event("OrderPlaced", t.object({ orderId: t.string() }));
const Order = aggregate("Order", {
  state: t.object({ id: t.string() }),
  errors: {},
  actions: {
    place({ state, emit }) {
      emit(OrderPlaced.create({ orderId: state.id }));
      return state;
    },
  },
});
const Orders = repository(Order);

const placeOrder = command({
  access: defineRoles("staff").any("staff"),
  schema: { input: t.object({ id: t.string() }), output: t.object({}), errors: {} },
  uses: { orders: Orders },
  async run({ input, uses, ok }) {
    const order = Order.create({ id: input.id });
    order.place();
    await uses.orders.save(order);
    return ok({});
  },
  examples: [{ name: "rejects a guest", input: { id: "ord_1" }, expect: { error: "unauthenticated" } }],
});

const ordersAdapter = adapter(Orders, { get: async () => null, save: async () => undefined });
const staff = { id: "stf_1", role: "staff" };

describe("connectOperations", () => {
  it("runs the subscribers of a command", async () => {
    const placedOrders: string[] = [];
    const recordOrder = subscriber({
      on: OrderPlaced,
      uses: {},
      run: ({ event: placed }) => void placedOrders.push(placed.payload.orderId),
      examples: [{ name: "runs", event: { orderId: "ord_1" }, expect: {} }],
    });
    const { executor } = await connectOperations(
      app({
        contexts: {
          operations: { "orders.placeOrder": placeOrder },
          subscribers: { "orders.recordOrder": recordOrder },
        },
        adapters: [ordersAdapter],
      }),
    );

    await executor.execute({ name: "orders.placeOrder", input: { id: "ord_1" }, actor: staff });

    expect(placedOrders).toEqual(["ord_1"]);
  });

  it("uses the actor of the call instead of authenticate", async () => {
    const { executor } = await connectOperations(
      app({
        contexts: { operations: { "orders.placeOrder": placeOrder } },
        adapters: [ordersAdapter],
        authenticate: () => null,
      }),
    );

    const outcome = await executor.execute({
      name: "orders.placeOrder",
      input: { id: "ord_1" },
      actor: staff,
    });

    expect(outcome).toEqual({ ok: true, data: {} });
  });
});
