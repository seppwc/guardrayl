import type { Infer, PlainData, Schema, ValidationIssue } from "../../schema/t";
import { failure, type Failure } from "./result";

export type ErrorSchemas = Record<string, Schema<unknown>>;

/** Builds declared errors: `return fail.<errorName>(payload)`, without a payload for `t.void()`. */
export type Fail<Errors extends ErrorSchemas> = {
  readonly [K in Extract<keyof Errors, string>]: (
    data: PlainData<Infer<Errors[K]>>,
  ) => Failure<K, Infer<Errors[K]>>;
};

export function describeIssues(issues: readonly ValidationIssue[]): string {
  return issues
    .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
    .join("; ");
}

export function createFail<Errors extends ErrorSchemas>(
  errors: Readonly<Errors>,
): Fail<Errors> {
  const builders = Object.entries(errors).map(([errorName, schema]) => {
    const build = (data: unknown): Failure => {
      const parsed = schema.parse(data);
      if (!parsed.ok) {
        throw new Error(
          `Payload for error "${errorName}" does not match its schema: ${describeIssues(parsed.issues)}`,
        );
      }
      return failure(errorName, parsed.value);
    };
    return [errorName, build] as const;
  });
  return Object.freeze(Object.fromEntries(builders)) as Fail<Errors>;
}
