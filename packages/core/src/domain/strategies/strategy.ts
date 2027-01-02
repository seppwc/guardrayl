import { t, type Infer, type PlainData, type Schema, type ValidationIssue } from "../../schema/t";
import { deepFreeze } from "../freeze";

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

export type NoParams = Record<never, never>;

export interface StrategyConfig<
  InputSchema extends Schema<unknown>,
  OutputSchema extends Schema<unknown>,
  Params extends object,
> {
  /** What it decides about. Strategies that can replace each other have the same one. */
  readonly input: InputSchema;
  /** What it decides. Strategies that can replace each other have the same one. */
  readonly output: OutputSchema;
  /** What only this strategy needs, as a `t.object()`. */
  readonly params?: Schema<Params>;
  readonly decide: (
    input: Readonly<Infer<InputSchema>>,
    params: Readonly<Params>,
  ) => PlainData<Infer<OutputSchema>>;
}

type Decide<Input, Output, Params> = [keyof Params] extends [never]
  ? (input: PlainData<Input>) => Output
  : (input: PlainData<Input>, params: PlainData<Params>) => Output;

export interface StrategyDefinition<Name extends string, Input, Output, Params = NoParams> {
  readonly name: Name;
  readonly params: Schema<Params>;
  /** Checks the input and the parameters, decides, and checks the output. */
  readonly decide: Decide<Input, Output, Params>;
}

/**
 * Defines one way to make a decision. Call it as `FlatRate.decide(order)`, or as
 * `Percentage.decide(order, { percent: 10 })` if it has `params`. To pick one of
 * several while the app runs, put them in a `registry()`.
 */
export function strategy<
  const Name extends string,
  InputSchema extends Schema<unknown>,
  OutputSchema extends Schema<unknown>,
  Params extends object = NoParams,
>(
  name: Name,
  config: StrategyConfig<InputSchema, OutputSchema, Params>,
): StrategyDefinition<Name, Infer<InputSchema>, Infer<OutputSchema>, Params> {
  type Input = Infer<InputSchema>;
  type Output = Infer<OutputSchema>;

  const paramsSchema = config.params ?? (t.object({}) as unknown as Schema<Params>);

  function validate<T>(schema: Schema<unknown>, subject: StrategySubject, data: unknown): T {
    const parsed = schema.parse(data);
    if (!parsed.ok) {
      throw new StrategyValidationError(name, subject, parsed.issues);
    }
    return deepFreeze(parsed.value) as T;
  }

  function decide(input: PlainData<Input>, params: unknown = {}): Output {
    const output = config.decide(
      validate<Input>(config.input, "input", input),
      validate<Params>(paramsSchema, "params", params),
    );
    return validate<Output>(config.output, "output", output);
  }

  return Object.freeze({
    name,
    params: paramsSchema,
    decide: decide as Decide<Input, Output, Params>,
  });
}
