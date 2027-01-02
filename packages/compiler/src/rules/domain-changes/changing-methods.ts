import { ContextLayout } from "guardrayl/internal";
import ts from "typescript";
import type { RuleContext } from "../../program";
import { forEachDescendant } from "../ast-helpers";

/** Whether the expression is `this`, or a field somewhere in it, such as `this.data.points`. */
function startsAtThis(expression: ts.Expression): boolean {
  let current = expression;
  while (
    ts.isPropertyAccessExpression(current) ||
    ts.isElementAccessExpression(current) ||
    ts.isNonNullExpression(current)
  ) {
    current = current.expression;
  }
  return current.kind === ts.SyntaxKind.ThisKeyword;
}

function assignsToThis(node: ts.Node): boolean {
  if (ts.isBinaryExpression(node)) {
    const { kind } = node.operatorToken;
    return (
      kind >= ts.SyntaxKind.FirstAssignment &&
      kind <= ts.SyntaxKind.LastAssignment &&
      startsAtThis(node.left)
    );
  }
  if (ts.isPrefixUnaryExpression(node) || ts.isPostfixUnaryExpression(node)) {
    const isStep =
      node.operator === ts.SyntaxKind.PlusPlusToken ||
      node.operator === ts.SyntaxKind.MinusMinusToken;
    return isStep && startsAtThis(node.operand);
  }
  return false;
}

/** The method of a class in `domain/` that a call runs, or `null` for any other call. */
export function findDomainMethod(
  call: ts.CallExpression,
  { checker, projectRoot }: RuleContext,
): ts.MethodDeclaration | null {
  const declaration = checker.getResolvedSignature(call)?.declaration;
  if (!declaration || !ts.isMethodDeclaration(declaration) || !ts.isClassLike(declaration.parent)) {
    return null;
  }
  const { fileName } = declaration.getSourceFile();
  return ContextLayout.parseLocation(fileName, projectRoot)?.layer === "domain"
    ? declaration
    : null;
}

/**
 * Tells whether a method changes an object of `domain/`: it assigns to a field of `this`, or
 * calls a method that does.
 */
export function createChangeFinder(ctx: RuleContext): (method: ts.MethodDeclaration) => boolean {
  const changesByMethod = new Map<ts.MethodDeclaration, boolean>();

  return function changesDomain(method): boolean {
    const known = changesByMethod.get(method);
    if (known !== undefined) {
      return known;
    }
    // Methods that call each other would otherwise never end.
    changesByMethod.set(method, false);
    let changes = false;
    forEachDescendant(method, (node) => {
      const called = !changes && ts.isCallExpression(node) ? findDomainMethod(node, ctx) : null;
      changes ||= assignsToThis(node) || (called !== null && changesDomain(called));
    });
    changesByMethod.set(method, changes);
    return changes;
  };
}
