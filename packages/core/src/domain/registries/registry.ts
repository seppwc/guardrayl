import type { Schema, ValidationIssue } from "../../schema/t";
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

type InputOf<Strategy extends RegistrableStrategy> = Parameters<Strategy["decide"]>[0];
type OutputOf<Strategy extends RegistrableStrategy> = ReturnType<Strategy["decide"]>;

/** A strategy that can take the place of `Strategy`. */
interface ReplacementFor<Strategy extends RegistrableStrategy> extends Registrable {
  readonly decide: (input: InputOf<Strategy>, params: never) => OutputOf<Strategy>;
}

type Strategies = readonly [RegistrableStrategy, ...RegistrableStrategy[]];

/** The strategy that a registry picked. It already has its parameters. */
export interface PickedStrategy<Input, Output> {
  readonly name: string;
  readonly decide: (input: Input) => Output;
}

export interface RegistryDefinition<Name extends string, Choice, Input, Output> {
  readonly name: Name;
  /** Accepts `{ kind, ...params }`. Use it as a field to store which strategy applies. */
  readonly choice: Schema<Choice>;
  /** Gives the strategy that `choice` picks, ready to `decide()`. */
  readonly get: (choice: Choice) => PickedStrategy<Input, Output>;
}

function assertMembers(registryName: string, members: readonly Registrable[]): void {
  if (members.length === 0) {
    throw new Error(`Registry "${registryName}" needs at least one strategy.`);
  }
  const names = new Set<string>();
  for (const { name } of members) {
    if (names.has(name)) {
      throw new Error(`Registry "${registryName}" has more than one strategy named "${name}".`);
    }
    names.add(name);
  }
}

/**
 * Lists the strategies that can be picked by name while the app runs, such as
 * from stored data. `Discounts.get({ kind: "percentage", percent: 10 })` gives the
 * strategy named `percentage`, which you then call as `discount.decide(order)`.
 */
export function registry<const Name extends string, const Members extends Strategies>(
  name: Name,
  strategies: Members & { readonly [K in keyof Members]: ReplacementFor<Members[0]> },
): RegistryDefinition<
  Name,
  ChoiceOf<Members[number]>,
  InputOf<Members[0]>,
  OutputOf<Members[0]>
> {
  type Choice = ChoiceOf<Members[number]>;
  type Input = InputOf<Members[0]>;
  type Output = OutputOf<Members[0]>;

  const members: readonly RegistrableStrategy[] = strategies;
  assertMembers(name, members);
  const strategyByName = new Map(members.map((member) => [member.name, member]));
  const choiceSchema = createChoiceSchema(name, members);

  function get(choice: Choice): PickedStrategy<Input, Output> {
    const parsed = choiceSchema.parse(choice);
    if (!parsed.ok) {
      throw new RegistryValidationError(name, parsed.issues);
    }
    const { kind, ...params } = parsed.value;
    const picked = strategyByName.get(kind) as ReplacementFor<Members[0]>;
    return Object.freeze({
      name: kind,
      decide: (input: Input) => picked.decide(input, params as never),
    });
  }

  return Object.freeze({
    name,
    choice: choiceSchema as unknown as Schema<Choice>,
    get,
  });
}
