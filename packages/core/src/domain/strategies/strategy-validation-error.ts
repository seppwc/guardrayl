import type { ValidationIssue } from "../../schema/t";

export type StrategySubject = "input" | "output" | "params";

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
