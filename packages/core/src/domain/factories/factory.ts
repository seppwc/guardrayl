import { t, type Infer, type PlainData, type Schema, type ValidationIssue } from "../../schema/t";
import type { AggregateInstance } from "../aggregates/aggregate-types";
import { recordEvents } from "../aggregates/pending-events";
import type { DomainEvent } from "../events/event";
import { toRunnableExamples, type FactoryExample, type RunnableDomainExample } from "../examples";
import { deepFreeze } from "../freeze";
import type { CallWithParams, NoParams } from "../params";
import { createPickableErrors, type DeclaredErrors } from "../results/declared-errors";
import { createFail, describeIssues, type ErrorSchemas, type Fail } from "../results/failures";
import { err, isFailure, ok, type ErrOf, type Failure, type Ok } from "../results/result";

type FactorySubject = "input" | "params";

export class FactoryValidationError extends Error {
  readonly factoryName: string;
  readonly issues: readonly ValidationIssue[];

  constructor(factoryName: string, subject: FactorySubject, issues: readonly ValidationIssue[]) {
    super(`Invalid ${subject} of ${factoryName}: ${describeIssues(issues)}`);
    this.name = "FactoryValidationError";
    this.factoryName = factoryName;
    this.issues = issues;
  }
}

/** The part of an aggregate definition that a factory uses. */
interface CreatableAggregate<State, Instance extends AggregateInstance<unknown>> {
  readonly state: Schema<State>;
  create(input: PlainData<State>): Instance;
}

export interface FactoryContext<Errors extends ErrorSchemas> {
  readonly fail: Fail<Errors>;
  /** Adds an event to the new aggregate, which is dispatched once it is saved. */
  emit(event: DomainEvent): void;
}

type FactoryOutcome<State, Errors extends ErrorSchemas> =
  | PlainData<State>
  | Failure<Extract<keyof Errors, string>, unknown>;

/** What `factory()` infers the failures from. `FactoryConfig` checks the arguments. */
type CreateFn<State, Errors extends ErrorSchemas> = (
  ctx: never,
  input: never,
  params: never,
) => FactoryOutcome<State, Errors>;

type FactoryResult<Instance, Create extends CreateFn<unknown, ErrorSchemas>> =
  | Ok<Instance>
  | ErrOf<Extract<ReturnType<Create>, Failure>>;

export interface FactoryConfig<
  State,
  Instance extends AggregateInstance<unknown>,
  InputSchema extends Schema<unknown>,
  Errors extends ErrorSchemas,
  Params extends object,
  Create extends CreateFn<State, Errors>,
> {
  /** The aggregate that it creates. */
  readonly creates: CreatableAggregate<State, Instance>;
  /** What it creates the aggregate from. Factories that can replace each other have the same one. */
  readonly input: InputSchema;
  /** What only this factory needs, as a `t.object()`. */
  readonly params?: Schema<Params>;
  /** Error name to payload schema; `{}` for none. */
  readonly errors: Errors;
  /** Returns the first state of the aggregate, or `fail.<errorName>(payload)`. */
  readonly create: Create &
    ((
      ctx: FactoryContext<Errors>,
      input: Readonly<Infer<InputSchema>>,
      params: Readonly<Params>,
    ) => FactoryOutcome<State, Errors>);
  /** The first state and the events, or an error. `guardrayl check` runs them. */
  readonly examples?: readonly FactoryExample<
    Infer<InputSchema>,
    NoInfer<Params>,
    NoInfer<State>,
    NoInfer<Errors>
  >[];
}

export interface FactoryDefinition<
  Name extends string,
  Input,
  Errors extends ErrorSchemas,
  Params,
  Result,
> {
  readonly kind: "factory";
  readonly name: Name;
  readonly params: Schema<Params>;
  readonly errors: DeclaredErrors<Errors>;
  readonly examples: readonly RunnableDomainExample[];
  /** Gives a new aggregate that is not saved yet, or a failure. */
  readonly create: CallWithParams<Input, Params, Result>;
}

/**
 * Defines one way to create an aggregate, with the rules that apply only then.
 * Call it as `OrderFromCart.create({ id, lines })`. The aggregate still checks its
 * own state, and does not know about the factory. To pick one of several while the
 * app runs, put them in a `registry()`.
 */
export function factory<
  const Name extends string,
  State,
  Instance extends AggregateInstance<unknown>,
  InputSchema extends Schema<unknown>,
  Errors extends ErrorSchemas,
  Create extends CreateFn<State, Errors>,
  Params extends object = NoParams,
>(
  name: Name,
  config: FactoryConfig<State, Instance, InputSchema, Errors, Params, Create>,
): FactoryDefinition<
  Name,
  Infer<InputSchema>,
  Errors,
  Params,
  FactoryResult<Instance, Create>
> {
  type Input = Infer<InputSchema>;
  type Result = FactoryResult<Instance, Create>;

  const errors = createPickableErrors(`Factory "${name}"`, config.errors);
  const fail = createFail<Errors>(config.errors);
  const paramsSchema = config.params ?? (t.object({}) as unknown as Schema<Params>);

  function validate<T>(schema: Schema<unknown>, subject: FactorySubject, data: unknown): T {
    const parsed = schema.parse(data);
    if (!parsed.ok) {
      throw new FactoryValidationError(name, subject, parsed.issues);
    }
    return deepFreeze(parsed.value) as T;
  }

  function create(input: PlainData<Input>, params: unknown = {}): Result {
    const emitted: DomainEvent[] = [];
    const emit = (domainEvent: DomainEvent) => {
      emitted.push(deepFreeze(domainEvent));
    };
    const outcome = config.create(
      { fail, emit },
      validate<Input>(config.input, "input", input),
      validate<Params>(paramsSchema, "params", params),
    );
    if (isFailure(outcome)) {
      return err(outcome) as Result;
    }
    const instance = config.creates.create(outcome as PlainData<State>);
    recordEvents(instance, emitted);
    return ok(instance) as Result;
  }

  return Object.freeze({
    kind: "factory",
    name,
    params: paramsSchema,
    errors,
    examples: toRunnableExamples(`Factory "${name}"`, config.examples),
    create: create as CallWithParams<Input, Params, Result>,
  });
}
