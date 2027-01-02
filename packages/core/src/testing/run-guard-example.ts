import { evaluateOperationAccess } from "../application/access/access";
import {
  guardDeny,
  isGuardDeny,
  type GuardDefinition,
  type RunnableGuardExample,
} from "../application/access/guard";
import type { Actor } from "../application/access/roles";
import { createCallContext } from "../application/call-context";
import { AdapterRegistry } from "../application/ports/adapter-registry";
import { ExampleAdapters } from "./example-adapters";
import { checkExpectedError, describeMismatch, formatValue } from "./mismatch";

type GuardOutcome =
  | { readonly ok: true; readonly data: unknown }
  | { readonly ok: false; readonly error: string };

async function callGuard(
  guard: GuardDefinition,
  { actor = null, input, given }: RunnableGuardExample,
): Promise<GuardOutcome> {
  const roleCheck = evaluateOperationAccess(guard, actor);
  if (!roleCheck.allowed) {
    return { ok: false, error: roleCheck.reason };
  }
  const parsed = guard.input.parse(input);
  if (!parsed.ok) {
    throw new Error(`invalid input: ${parsed.issues.map(({ message }) => message).join("; ")}`);
  }
  const { adapters } = new ExampleAdapters([guard.uses], given);
  const resource = await guard.check({
    actor: actor as Actor,
    input: parsed.value,
    uses: new AdapterRegistry(adapters).bindUses(guard.uses, createCallContext({})),
    deny: guardDeny,
  });
  return isGuardDeny(resource)
    ? { ok: false, error: resource.reason }
    : { ok: true, data: resource };
}

/** Runs one example, with the roles of the guard, and returns why it failed, or `null`. */
export async function runGuardExample(
  guard: GuardDefinition,
  example: RunnableGuardExample,
): Promise<string | null> {
  const { expect: expected } = example;
  const outcome = await callGuard(guard, example);
  if ("error" in expected) {
    return checkExpectedError(expected, outcome);
  }
  return outcome.ok
    ? describeMismatch("resource", expected.resource, outcome.data)
    : `expected resource ${formatValue(expected.resource)}, but got "${outcome.error}"`;
}
