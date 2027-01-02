import type { PlainData } from "../schema/t";
import type { DomainEvent } from "./events/event";

/** The arguments of a method, in order. A method without arguments needs no `input`. */
type ExampleArguments<Args extends readonly unknown[]> = Args extends readonly []
  ? { readonly input?: readonly [] }
  : { readonly input: Readonly<Args> };

/** What `params` an example passes. A definition without parameters takes none. */
type ExampleParams<Params> = [keyof Params] extends [never]
  ? { readonly params?: undefined }
  : { readonly params: PlainData<Params> };

/** An error that the definition declares, and its payload if that matters to the example. */
interface ExpectedError<ErrorName> {
  readonly error: ErrorName;
  readonly data?: unknown;
}

interface ExpectedState<State> {
  readonly state: PlainData<State>;
  /** Every event that it emits, in order. Defaults to none. */
  readonly events?: readonly DomainEvent[];
}

type ErrorNameOf<Errors> = Extract<keyof Errors, string>;

type ActionExample<State, Errors, Args extends readonly unknown[]> = {
  readonly name: string;
  /** The state before the action. */
  readonly given: PlainData<State>;
  readonly expect: ExpectedState<State> | ExpectedError<ErrorNameOf<Errors>>;
} & ExampleArguments<Args>;

/**
 * TypeScript checks the examples a first time before it knows the types of the functions. They then
 * have any name, and no example would fit. Without functions, this adds no keys to an intersection.
 */
type OnceInferred<Functions, Examples> = string extends keyof Functions
  ? unknown
  : [keyof Functions] extends [never]
    ? unknown
    : Examples;

export type ActionExamples<State, Errors, Actions> = OnceInferred<Actions, {
  readonly [K in keyof Actions]?: Actions[K] extends (ctx: never, ...args: infer Args) => unknown
    ? readonly ActionExample<State, Errors, Args>[]
    : never;
}>;

type MethodExample<Data, Args extends readonly unknown[], Output> = {
  readonly name: string;
  /** The data that the method is called on. */
  readonly given: PlainData<Data>;
  readonly expect: { readonly output: PlainData<Output> };
} & ExampleArguments<Args>;

/** Examples of methods that only answer. `Methods` has them as a caller sees them. */
export type MethodExamples<Data, Methods> = OnceInferred<Methods, {
  readonly [K in keyof Methods]?: Methods[K] extends (...args: infer Args) => infer Output
    ? readonly MethodExample<Data, Args, Output>[]
    : never;
}>;

export type FactoryExample<Input, Params, State, Errors> = {
  readonly name: string;
  readonly input: PlainData<Input>;
  readonly expect: ExpectedState<State> | ExpectedError<ErrorNameOf<Errors>>;
} & ExampleParams<Params>;

export type StrategyExample<Input, Params, Output> = {
  readonly name: string;
  readonly input: PlainData<Input>;
  readonly expect: { readonly output: PlainData<Output> };
} & ExampleParams<Params>;

/** An example whose types were already checked by the definition that it belongs to. */
export interface RunnableDomainExample {
  readonly name: string;
  readonly given?: unknown;
  readonly input?: unknown;
  readonly params?: unknown;
  readonly expect: Readonly<Record<string, unknown>>;
}

/** Keyed by the name of an action or another method. */
export type RunnableMethodExamples = Readonly<Record<string, readonly RunnableDomainExample[]>>;

function assertExampleNames(owner: string, examples: readonly RunnableDomainExample[]): void {
  for (const { name } of examples) {
    if (typeof name !== "string" || name.trim() === "") {
      throw new Error(`${owner} has an example without a name.`);
    }
  }
}

/** `owner` names the definition in messages, such as `Factory "NewOrder"`. */
export function toRunnableExamples(
  owner: string,
  examples: readonly unknown[] = [],
): readonly RunnableDomainExample[] {
  const runnable = examples as readonly RunnableDomainExample[];
  assertExampleNames(owner, runnable);
  return runnable;
}

/** Every one of `expectedMethods` is a key of the result, also those without an example. */
export function toRunnableMethodExamples(
  owner: string,
  examples: unknown = {},
  expectedMethods: readonly string[] = [],
): RunnableMethodExamples {
  const examplesByMethod = examples as RunnableMethodExamples;
  for (const methodExamples of Object.values(examplesByMethod)) {
    assertExampleNames(owner, methodExamples);
  }
  return {
    ...Object.fromEntries(expectedMethods.map((methodName) => [methodName, []])),
    ...examplesByMethod,
  };
}
