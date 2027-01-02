import type { AggregateInstance } from "../domain/aggregates/aggregate-types";
import { drainEvents } from "../domain/aggregates/pending-events";
import type { RunnableDomainExample, RunnableMethodExamples } from "../domain/examples";
import type { Err, Ok } from "../domain/results/result";
import { checkExpectedError, describeMismatch, formatValue } from "./mismatch";

type Instance = AggregateInstance<unknown>;
type Method = (...args: readonly unknown[]) => unknown;

interface ExampleAggregate {
  readonly kind: "aggregate";
  readonly errors: object;
  readonly examples: RunnableMethodExamples;
  create(state: never): Instance;
}

interface ExampleFactory {
  readonly kind: "factory";
  readonly errors: object;
  readonly examples: readonly RunnableDomainExample[];
  create(input: never, params: never): Ok<Instance> | Err;
}

interface ExampleStrategy {
  readonly kind: "strategy";
  readonly examples: readonly RunnableDomainExample[];
  decide(input: never, params: never): unknown;
}

interface ExampleData {
  readonly kind: "value" | "entity";
  readonly examples: RunnableMethodExamples;
  create(data: never): unknown;
}

/** What belongs to the domain and can have examples. It needs no ports to run them. */
export type DomainDefinition = ExampleAggregate | ExampleFactory | ExampleStrategy | ExampleData;

const DOMAIN_KINDS = new Set<unknown>(["aggregate", "factory", "strategy", "value", "entity"]);

export function isDomainDefinition(value: unknown): value is DomainDefinition {
  return (
    typeof value === "object" &&
    value !== null &&
    "kind" in value &&
    DOMAIN_KINDS.has(value.kind) &&
    "examples" in value
  );
}

function checkInstance(
  { expect: expected }: RunnableDomainExample,
  result: Ok<unknown> | Err,
  getInstance: () => Instance,
): string | null {
  if (typeof expected.error === "string") {
    return checkExpectedError(
      { error: expected.error, data: expected.data },
      result.ok
        ? { ok: true, data: getInstance().state }
        : { ok: false, error: result.error.name, data: result.error.data },
    );
  }
  if (!result.ok) {
    return `expected state ${formatValue(expected.state)}, but got ${formatValue(result.error)}`;
  }
  const instance = getInstance();
  return (
    describeMismatch("state", expected.state, instance.state) ??
    describeMismatch("events", expected.events ?? [], drainEvents(instance))
  );
}

/** Calls an action, a derived function, or a method of a value or an entity. */
function checkMethod(
  definition: ExampleAggregate | ExampleData,
  methodName: string,
  example: RunnableDomainExample,
): string | null {
  const subject = definition.create(example.given as never) as Readonly<Record<string, Method>>;
  const method = subject[methodName];
  if (method === undefined) {
    throw new Error(`there is no method "${methodName}"`);
  }
  const answer = method(...((example.input ?? []) as readonly unknown[]));
  return "output" in example.expect
    ? describeMismatch("output", example.expect.output, answer)
    : checkInstance(example, answer as Ok<unknown> | Err, () => subject as unknown as Instance);
}

function checkFactory(factory: ExampleFactory, example: RunnableDomainExample): string | null {
  const { input, params = {} } = example;
  const result = factory.create(input as never, params as never);
  return checkInstance(example, result, () => (result as Ok<Instance>).value);
}

function checkStrategy(strategy: ExampleStrategy, example: RunnableDomainExample): string | null {
  const { input, params = {}, expect: expected } = example;
  const output = strategy.decide(input as never, params as never);
  return describeMismatch("output", expected.output, output);
}

/** One definition, or one method of it, with its examples. */
export interface DomainExampleGroup {
  /** Such as `ordering.NewOrder`, or `ordering.Order.place` for an action. */
  readonly name: string;
  readonly examples: readonly RunnableDomainExample[];
  /** Returns why an example failed, or `null`. */
  check(example: RunnableDomainExample): string | null;
}

export function groupDomainExamples(
  name: string,
  definition: DomainDefinition,
): readonly DomainExampleGroup[] {
  switch (definition.kind) {
    case "factory":
      return [
        { name, examples: definition.examples, check: (example) => checkFactory(definition, example) },
      ];
    case "strategy":
      return [
        { name, examples: definition.examples, check: (example) => checkStrategy(definition, example) },
      ];
    default:
      return Object.entries(definition.examples).map(([methodName, examples]) => ({
        name: `${name}.${methodName}`,
        examples,
        check: (example) => checkMethod(definition, methodName, example),
      }));
  }
}
