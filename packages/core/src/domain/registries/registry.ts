import type { Schema, ValidationIssue } from "../../schema/t";
import type { Err, Ok } from "../results/result";
import { createChoiceSchema, type ChoiceOf, type Registrable } from "./choice-schema";

export class RegistryValidationError extends Error {
  readonly registryName: string;
  readonly issues: readonly ValidationIssue[];

  constructor(registryName: string, issues: readonly ValidationIssue[]) {
    const summary = issues.map((issue) => issue.message).join("; ");
    super(`Invalid choice from ${registryName}: ${summary}`);
    this.name = "RegistryValidationError";
    this.registryName = registryName;
    this.issues = issues;
  }
}

interface RegistrableStrategy extends Registrable {
  readonly decide: (input: never, params: never) => unknown;
}

interface RegistrableFactory extends Registrable {
  readonly create: (input: never, params: never) => Ok<unknown> | Err;
}

type AtLeastOne<Member> = readonly [Member, ...Member[]];
type FirstArgument<Fn extends (input: never, params: never) => unknown> = Parameters<Fn>[0];
type CreatedBy<Factory extends RegistrableFactory> = Extract<
  ReturnType<Factory["create"]>,
  { ok: true }
>;

/** A strategy that can take the place of `First`. */
interface StrategyLike<First extends RegistrableStrategy> extends Registrable {
  readonly decide: (
    input: FirstArgument<First["decide"]>,
    params: never,
  ) => ReturnType<First["decide"]>;
}

/** A factory that can take the place of `First`. It may fail in other ways. */
interface FactoryLike<First extends RegistrableFactory> extends Registrable {
  readonly create: (
    input: FirstArgument<First["create"]>,
    params: never,
  ) => CreatedBy<First> | Err;
}

/** The strategy that a registry picked. It already has its parameters. */
export interface PickedStrategy<Input, Output> {
  readonly name: string;
  readonly decide: (input: Input) => Output;
}

/** The factory that a registry picked. It already has its parameters. */
export interface PickedFactory<Input, Result> {
  readonly name: string;
  readonly create: (input: Input) => Result;
}

export interface RegistryDefinition<Name extends string, Choice, Picked> {
  readonly name: Name;
  /** Accepts `{ kind, ...params }`. Use it as a field to store the choice. */
  readonly choice: Schema<Choice>;
  /** Gives the strategy or factory that `choice` picks, ready to call. */
  readonly get: (choice: Choice) => Picked;
}

function assertMembers(registryName: string, members: readonly Registrable[]): void {
  if (members.length === 0) {
    throw new Error(`Registry "${registryName}" needs at least one strategy or factory.`);
  }
  const names = new Set<string>();
  for (const { name } of members) {
    if (names.has(name)) {
      throw new Error(`Registry "${registryName}" lists more than one "${name}".`);
    }
    names.add(name);
  }
}

/** The member as the caller gets it, which no longer asks for parameters. */
function fillInParams(member: RegistrableStrategy | RegistrableFactory, params: object) {
  const { name } = member;
  return Object.freeze(
    "decide" in member
      ? { name, decide: (input: never) => member.decide(input, params as never) }
      : { name, create: (input: never) => member.create(input, params as never) },
  );
}

/**
 * Lists the strategies, or the factories, that can be picked by name while the app
 * runs, such as from stored data. `Discounts.get({ kind: "percentage", percent: 10 })`
 * gives the strategy named `percentage`, which you then call as `discount.decide(order)`.
 */
export function registry<
  const Name extends string,
  const Members extends AtLeastOne<RegistrableStrategy>,
>(
  name: Name,
  strategies: Members & { readonly [K in keyof Members]: StrategyLike<Members[0]> },
): RegistryDefinition<
  Name,
  ChoiceOf<Members[number]>,
  PickedStrategy<FirstArgument<Members[0]["decide"]>, ReturnType<Members[0]["decide"]>>
>;
export function registry<
  const Name extends string,
  const Members extends AtLeastOne<RegistrableFactory>,
>(
  name: Name,
  factories: Members & { readonly [K in keyof Members]: FactoryLike<Members[0]> },
): RegistryDefinition<
  Name,
  ChoiceOf<Members[number]>,
  PickedFactory<FirstArgument<Members[0]["create"]>, ReturnType<Members[number]["create"]>>
>;
export function registry(
  name: string,
  members: readonly (RegistrableStrategy | RegistrableFactory)[],
): unknown {
  assertMembers(name, members);
  const memberByName = new Map(members.map((member) => [member.name, member]));
  const choiceSchema = createChoiceSchema(name, members);

  function get(choice: unknown) {
    const parsed = choiceSchema.parse(choice);
    if (!parsed.ok) {
      throw new RegistryValidationError(name, parsed.issues);
    }
    const { kind, ...params } = parsed.value;
    // The schema accepts only the names of members.
    return fillInParams(memberByName.get(kind)!, params);
  }

  return Object.freeze({ name, choice: choiceSchema, get });
}
