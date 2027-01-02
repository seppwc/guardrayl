import { describe, expect, it } from "vitest";
import { guard, type GuardDenyReason } from "../application/access/guard";
import { defineRoles } from "../application/access/roles";
import { readPort } from "../application/ports/ports";
import { t } from "../schema/t";
import { runExamples } from "./run-examples";

const roles = defineRoles("customer", "staff");
const Orders = readPort<{ findOwner(orderId: string): Promise<string | null> }>("orders");

describe("examples of guards", () => {
  it("passes with the resource that the guard loads", async () => {
    const result = await runExamples({
      canView: createCanView("usr_1", { resource: { orderId: "o1" } }),
    });

    expect(result).toMatchObject({ passed: 1, failures: [], withoutExamples: [] });
  });

  it.each<[string | null, string, GuardDenyReason]>([
    [null, "customer", "unauthenticated"],
    ["usr_1", "staff", "forbidden"],
    ["usr_2", "customer", "notFound"],
  ])("denies %s with the role %s as %s", async (actorId, role, error) => {
    const result = await runExamples({ canView: createCanView(actorId, { error }, role) });

    expect(result.failures).toEqual([]);
  });

  it.each([
    ["usr_1", { error: "notFound" }, 'expected error "notFound", but succeeded'],
    ["usr_2", { resource: { orderId: "o1" } }, 'but got "notFound"'],
    ["usr_1", { resource: { orderId: "o2" } }, "expected resource"],
  ] as const)("fails when %s does not get %j", async (actorId, expected, problem) => {
    const result = await runExamples({ canView: createCanView(actorId, expected) });

    expect(result.failures[0]?.message).toContain(problem);
  });

  it("asks for an example of a guard without any", async () => {
    const anybody = guard({
      access: "public",
      input: t.object({}),
      uses: {},
      check: () => ({}),
    });

    const result = await runExamples({ "ordering.anybody": anybody });

    expect(result.withoutExamples).toEqual(["ordering.anybody"]);
  });

  function createCanView(
    actorId: string | null,
    expected: { readonly resource: { orderId: string } } | { readonly error: GuardDenyReason },
    role = "customer",
  ) {
    return guard({
      access: roles.any("customer"),
      input: t.object({ orderId: t.string() }),
      uses: { orders: Orders },
      async check({ actor, input, uses, deny }) {
        const ownerId = await uses.orders.findOwner(input.orderId);
        return ownerId === actor.id ? { orderId: input.orderId } : deny.notFound();
      },
      examples: [
        {
          name: "checks the owner",
          actor: actorId === null ? null : { id: actorId, role },
          input: { orderId: "o1" },
          given: { orders: { findOwner: "usr_1" } },
          expect: expected,
        },
      ],
    });
  }
});
