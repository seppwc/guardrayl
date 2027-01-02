import type { Infer, PlainData, Schema, ValidationIssue } from "../../schema/t";
import { deepFreeze } from "../freeze";
import {
  createVariantSchema,
  type NoParams,
  type ParamsOf,
  type ParamsSchemas,
  type StrategyVariant,
} from "./variant-schema";

type StrategySubject = "input" | "output" | "params";

export class StrategyValidationError extends Error {
  readonly strategyName: string;
  readonly issues: readonly ValidationIssue[];

  constructor(strategyName: string, subject: StrategySubject, issues: readonly ValidationIssue[]) {
    const summary = issues.map((issue) => issue.message).join("; ");
    super(`Invalid ${subject} of ${strategyName}: ${summary}`);
    this.name = "StrategyValidationError";
    this.strategyName = strategyName;
    this.issues = issues;
  }
}

type StrategyVariantFn<Input, Output, Params> = (
  input: Readonly<Input>,
  params: Readonly<Params>,
) => PlainData<Output>;

export interface StrategyConfig<
  VariantName extends string,
  InputSchema extends Schema<unknown>,
  OutputSchema extends Schema<unknown>,
  Params extends ParamsSchemas,
> {
  /** What every variant receives. */
  readonly input: InputSchema;
  /** What every variant returns. */
  readonly output: OutputSchema;
  /** What only some of the variants need, by the name of the variant. */
  readonly params?: Params;
  /** Interchangeable answers to the same question, by name. */
  readonly variants: {
    readonly [K in VariantName]: StrategyVariantFn<
      Infer<InputSchema>,
      Infer<OutputSchema>,
      ParamsOf<Params, K>
    >;
  };
}

export type StrategyDefinition<
  Name extends string,
  VariantName extends string,
  Input,
  Output,
  Params = NoParams,
> = {
  readonly name: Name;
  /**
   * Accepts what picks a variant: its name, or `{ kind, ...params }` if the strategy has `params`.
   * Use it as a field to store which one applies.
   */
  readonly variant: Schema<StrategyVariant<VariantName, Params>>;
  /** Runs the variant that `variant` picks. */
  use(variant: StrategyVariant<VariantName, Params>, input: PlainData<Input>): Output;
} & {
  readonly [K in VariantName]: K extends keyof Params
    ? (input: PlainData<Input>, params: PlainData<ParamsOf<Params, K>>) => Output
    : (input: PlainData<Input>) => Output;
};

const RESERVED_VARIANT_NAMES = new Set(["name", "variant", "use"]);

function assertVariantNames(strategyName: string, variantNames: readonly string[]): void {
  if (variantNames.length === 0) {
    throw new Error(`Strategy "${strategyName}" needs at least one variant.`);
  }
  for (const variantName of variantNames) {
    if (RESERVED_VARIANT_NAMES.has(variantName)) {
      throw new Error(`Strategy "${strategyName}" cannot define reserved variant "${variantName}"`);
    }
  }
}

/**
 * Defines one decision that can be made in several ways. Call a variant as
 * `ShippingCost.flatRate(order)`, or pick it by name with
 * `ShippingCost.use(customer.state.shipping, order)`. With `params`, pick it as
 * `Discount.use({ kind: "percentage", percent: 10 }, order)`.
 */
export function strategy<
  const Name extends string,
  VariantName extends string,
  InputSchema extends Schema<unknown>,
  OutputSchema extends Schema<unknown>,
  Params extends ParamsSchemas = NoParams,
>(
  name: Name,
  config: StrategyConfig<VariantName, InputSchema, OutputSchema, Params>,
): StrategyDefinition<Name, VariantName, Infer<InputSchema>, Infer<OutputSchema>, Params> {
  type Input = Infer<InputSchema>;
  type Output = Infer<OutputSchema>;
  type Variant = string | { readonly kind: string };

  const variantNames = Object.keys(config.variants);
  assertVariantNames(name, variantNames);
  const variantSchema = createVariantSchema(name, variantNames, config.params);

  function validate<T>(schema: Schema<unknown>, subject: StrategySubject, data: unknown): T {
    const parsed = schema.parse(data);
    if (!parsed.ok) {
      throw new StrategyValidationError(name, subject, parsed.issues);
    }
    return deepFreeze(parsed.value) as T;
  }

  function use(variant: Variant, input: PlainData<Input>): Output {
    const variantName = typeof variant === "string" ? variant : variant.kind;
    if (!Object.hasOwn(config.variants, variantName)) {
      throw new Error(`Strategy "${name}" has no variant "${variantName}"`);
    }
    const checked = validate<Variant>(variantSchema, "params", variant);
    const { kind: _kind, ...params } = typeof checked === "string" ? { kind: checked } : checked;
    const decide = config.variants[variantName as VariantName] as StrategyVariantFn<
      Input,
      Output,
      unknown
    >;
    const output = decide(validate<Readonly<Input>>(config.input, "input", input), params);
    return validate<Output>(config.output, "output", output);
  }

  const boundVariants = Object.fromEntries(
    variantNames.map((variantName) => [
      variantName,
      (input: PlainData<Input>, params?: object) =>
        use(config.params ? { ...params, kind: variantName } : variantName, input),
    ]),
  );

  return Object.freeze({
    ...boundVariants,
    name,
    variant: variantSchema,
    use,
  }) as unknown as StrategyDefinition<Name, VariantName, Input, Output, Params>;
}
