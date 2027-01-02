declare const RESULT_BRAND: unique symbol;

export interface Ok<T> {
  readonly [RESULT_BRAND]?: "ok";
  readonly ok: true;
  readonly value: T;
}

/** What `fail.<errorName>(payload)` gives: the name of a declared error, and its payload. */
export interface Failure<Name extends string = string, Data = unknown> {
  /** Exists only in types, for `guardrayl check`. */
  readonly __failure?: true;
  readonly name: Name;
  readonly data: Data;
}

/** A result that failed. To pass the failure on, return its `error`. */
export interface Err<Name extends string = string, Data = unknown> {
  readonly [RESULT_BRAND]?: "err";
  readonly ok: false;
  readonly error: Failure<Name, Data>;
}

/** The failed results for these failures, one for each. */
export type ErrOf<F> = F extends Failure<infer Name, infer Data> ? Err<Name, Data> : never;

export type Result<T, Name extends string = string, Data = unknown> = Ok<T> | Err<Name, Data>;

const okInstances = new WeakSet<object>();
const errInstances = new WeakSet<object>();
const failures = new WeakSet<object>();

export function ok<T>(value: T): Ok<T> {
  const result: Ok<T> = { ok: true, value };
  okInstances.add(result);
  return result;
}

export function failure<const Name extends string, Data>(
  name: Name,
  data: Data,
): Failure<Name, Data> {
  const created: Failure<Name, Data> = { name, data };
  failures.add(created);
  return created;
}

export function err<Name extends string, Data>(error: Failure<Name, Data>): Err<Name, Data> {
  const result: Err<Name, Data> = { ok: false, error };
  errInstances.add(result);
  return result;
}

export function isOk(value: unknown): value is Ok<unknown> {
  return typeof value === "object" && value !== null && okInstances.has(value);
}

export function isErr(value: unknown): value is Err {
  return typeof value === "object" && value !== null && errInstances.has(value);
}

export function isFailure(value: unknown): value is Failure {
  return typeof value === "object" && value !== null && failures.has(value);
}
