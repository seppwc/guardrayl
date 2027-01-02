import ts from "typescript";
import type { RuleContext } from "../../program";
import { forEachDescendant, getFrameworkFunctionName, unwrapExpression } from "../ast-helpers";

export interface FactoryCall {
  /** The constant that the factory is assigned to. */
  readonly name: string;
  readonly config: ts.ObjectLiteralExpression;
}

function toFactoryCall(node: ts.Node, ctx: RuleContext): FactoryCall | null {
  if (
    !ts.isVariableDeclaration(node) ||
    !ts.isIdentifier(node.name) ||
    !node.initializer ||
    !ts.isCallExpression(node.initializer) ||
    getFrameworkFunctionName(node.initializer.expression, ctx) !== "factory"
  ) {
    return null;
  }
  const configArgument = node.initializer.arguments[1];
  const config = configArgument && unwrapExpression(configArgument);
  return config && ts.isObjectLiteralExpression(config) ? { name: node.name.text, config } : null;
}

/** Finds each `const <name> = factory("...", { ... })` in a file. */
export function findFactoryCalls(sourceFile: ts.SourceFile, ctx: RuleContext): FactoryCall[] {
  const calls: FactoryCall[] = [];
  forEachDescendant(sourceFile, (node) => {
    const call = toFactoryCall(node, ctx);
    if (call) {
      calls.push(call);
    }
  });
  return calls;
}
