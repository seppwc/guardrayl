import ts from "typescript";
import type { CheckRule, RuleContext } from "../../program";
import { createDiagnostic, findTransactions, getPropertyByName, resolveSymbol } from "../ast-helpers";
import { findFactoryCalls, type FactoryCall } from "./factory-calls";

const RULE_NAME = "use-factory";

/** The aggregate in `creates` of a factory. */
function getCreatedAggregate({ config }: FactoryCall, checker: ts.TypeChecker) {
  const property = getPropertyByName(config, "creates");
  return property && ts.isPropertyAssignment(property)
    ? resolveSymbol(checker.getSymbolAtLocation(property.initializer), checker)
    : undefined;
}

function findFactoriesByAggregate(ctx: RuleContext): ReadonlyMap<ts.Symbol, readonly string[]> {
  const factoriesByAggregate = new Map<ts.Symbol, string[]>();
  for (const factoryCall of ctx.sourceFiles.flatMap((file) => findFactoryCalls(file, ctx))) {
    const aggregate = getCreatedAggregate(factoryCall, ctx.checker);
    if (aggregate) {
      const factoryNames = factoriesByAggregate.get(aggregate) ?? [];
      factoriesByAggregate.set(aggregate, [...factoryNames, factoryCall.name]);
    }
  }
  return factoriesByAggregate;
}

/** `Order.create()` in a transaction would skip the rules and events of its factories. */
export const useFactoryRule: CheckRule = (ctx) => {
  const { sourceFiles, checker } = ctx;
  const factoriesByAggregate = findFactoriesByAggregate(ctx);

  return sourceFiles.flatMap((sourceFile) =>
    findTransactions(sourceFile, ctx).flatMap(({ body }) => {
      return findCreateCalls(body).flatMap(({ call, aggregate }) => {
        const symbol = resolveSymbol(checker.getSymbolAtLocation(aggregate), checker);
        const factoryNames = symbol && factoriesByAggregate.get(symbol);
        if (!factoryNames) {
          return [];
        }
        return [
          createDiagnostic(
            sourceFile,
            call,
            RULE_NAME,
            `${aggregate.text}.create() skips the rules of ${factoryNames.join(" and ")}.`,
            `Create it with ${factoryNames.map((name) => `${name}.create()`).join(" or ")}, and add a factory if none fits.`,
          ),
        ];
      });
    }),
  );
};

interface CreateCall {
  readonly call: ts.CallExpression;
  readonly aggregate: ts.Identifier;
}

function findCreateCalls(body: ts.Node): CreateCall[] {
  const calls: CreateCall[] = [];
  function visit(node: ts.Node): void {
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      node.expression.name.text === "create" &&
      ts.isIdentifier(node.expression.expression)
    ) {
      calls.push({ call: node, aggregate: node.expression.expression });
    }
    ts.forEachChild(node, visit);
  }
  visit(body);
  return calls;
}
