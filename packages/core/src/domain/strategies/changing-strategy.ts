import type { PlainData, Schema } from "../../schema/t";
import { finishDraft, startDraft } from "../drafts/draft";
import type { Draft } from "../drafts/draft-types";
import { deepFreeze } from "../freeze";
import { StrategyValidationError, type StrategySubject } from "./strategy-validation-error";

export type ParamsSchemas = Readonly<Record<string, Schema<object>>>;
type NoParams = Record<never, never>;

type ParamsOf<Params, VariantName> = VariantName extends keyof Params
  ? Params[VariantName] extends Schema<infer T>
    ? T
    : never
  : NoParams;

/** The name of a variant as `kind`, with the parameters of that variant. */
export type StrategyChoice<VariantName extends string, Params> = {
  [K in VariantName]: { readonly kind: K } & PlainData<ParamsOf<Params, K>>;
}[VariantName];

export interface ChangingStrategyConfig<
  VariantName extends string,
  State,
  Params extends ParamsSchemas,
> {
  /** What every variant changes. */
  readonly changes: Schema<State>;
  /** What only some of the variants need, by the name of the variant. */
  readonly params?: Params;
  /**
   * Interchangeable changes, by name. Each changes the draft, and returns nothing. The return
   * type is not only `void`, because TypeScript would then accept a variant that returns data.
   */
  readonly variants: {
    readonly [K in VariantName]: (
      draft: Draft<State>,
      params: Readonly<ParamsOf<Params, K>>,
    ) => void | undefined;
  };
}

export interface ChangingStrategyDefinition<
  Name extends string,
  VariantName extends string,
  State,
  Params extends ParamsSchemas,
> {
  readonly name: Name;
  /** Runs the chosen variant on a copy of `state`, and returns the result. */
  use(choice: StrategyChoice<VariantName, Params>, state: PlainData<State>): State;
  /** Runs the chosen variant on a draft, such as the one of an action, which validates it. */
  change(choice: StrategyChoice<VariantName, Params>, draft: Draft<State>): void;
}

type AnyVariant = (draft: unknown, params: unknown) => unknown;

export function createChangingStrategy<
  Name extends string,
  VariantName extends string,
  State,
  Params extends ParamsSchemas,
>(
  name: Name,
  config: ChangingStrategyConfig<VariantName, State, Params>,
): ChangingStrategyDefinition<Name, VariantName, State, Params> {
  type Choice = StrategyChoice<VariantName, Params>;

  function validate<T>(schema: Schema<T>, subject: StrategySubject, data: unknown): T {
    const parsed = schema.parse(data);
    if (!parsed.ok) {
      throw new StrategyValidationError(name, subject, parsed.issues);
    }
    return deepFreeze(parsed.value) as T;
  }

  function change(choice: Choice, draft: Draft<State>): void {
    const { kind, ...params } = choice as { kind: VariantName };
    if (!Object.hasOwn(config.variants, kind)) {
      throw new Error(`Strategy "${name}" has no variant "${kind}"`);
    }
    if (Object.isFrozen(draft)) {
      throw new Error(`Strategy "${name}" can only change a draft. For other data, call use().`);
    }
    const paramsSchema = config.params?.[kind];
    const runVariant = config.variants[kind] as AnyVariant;
    const returned = runVariant(
      draft,
      paramsSchema ? validate<object>(paramsSchema, "params", params) : {},
    );
    if (returned !== undefined) {
      throw new Error(`Variant "${kind}" of "${name}" must change the draft, and return nothing.`);
    }
  }

  return Object.freeze({
    name,
    change,
    use(choice: Choice, state: PlainData<State>): State {
      const draft = startDraft(validate(config.changes, "input", state));
      change(choice, draft);
      return validate(config.changes, "output", finishDraft(draft));
    },
  });
}

