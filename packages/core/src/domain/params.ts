import type { PlainData } from "../schema/t";

export type NoParams = Record<never, never>;

/** A function that takes parameters as its second argument, if the definition has any. */
export type CallWithParams<Input, Params, Output> = [keyof Params] extends [never]
  ? (input: PlainData<Input>) => Output
  : (input: PlainData<Input>, params: PlainData<Params>) => Output;
