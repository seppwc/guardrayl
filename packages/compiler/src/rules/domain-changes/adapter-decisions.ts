import { ContextLayout } from "guardrayl/internal";
import ts from "typescript";
import type { CheckRule, RuleContext, Version } from "../../program";
import { createDiagnostic, forEachDescendant, getPropertyType } from "../ast-helpers";
import { createChangeFinder, findDomainMethod } from "./changing-methods";

const RULE_NAME = "adapter-decisions";
const FAILS_FROM: Version = "1.0.0";
const FIX =
  "Load and save it through a repository(), and call this in the run() of a command, where examples can prove it. Get times and random values from a readPort().";

/** Whether the call runs an action of an aggregate. Only actions return an `ok`. */
function isAction(call: ts.CallExpression, { checker }: RuleContext): boolean {
  if (!ts.isPropertyAccessExpression(call.expression)) {
    return false;
  }
  const receiver = checker.getNonNullableType(
    checker.getTypeAtLocation(call.expression.expression),
  );
  const result = checker.getNonNullableType(checker.getTypeAtLocation(call));
  return (
    checker.getPropertyOfType(receiver, "__aggregate") !== undefined &&
    getPropertyType(result, "ok", checker) !== undefined
  );
}

/** A rule that runs in an adapter is replaced by a stub in every example, so nothing proves it. */
export const adapterDecisionsRule: CheckRule = (ctx) => {
  const changesDomain = createChangeFinder(ctx);

  return ctx.sourceFiles
    .filter(
      ({ fileName }) =>
        ContextLayout.parseLocation(fileName, ctx.projectRoot)?.layer === "adapters",
    )
    .flatMap((sourceFile) => {
      const calls: ts.CallExpression[] = [];
      forEachDescendant(sourceFile, (node) => {
        if (!ts.isCallExpression(node)) {
          return;
        }
        const method = findDomainMethod(node, ctx);
        if (method ? changesDomain(method) : isAction(node, ctx)) {
          calls.push(node);
        }
      });
      return calls.map((call) => ({
        ...createDiagnostic(
          sourceFile,
          call,
          RULE_NAME,
          `${call.expression.getText(sourceFile)}() changes the domain in an adapter, which no example runs.`,
          FIX,
        ),
        failsFrom: FAILS_FROM,
      }));
    });
};
