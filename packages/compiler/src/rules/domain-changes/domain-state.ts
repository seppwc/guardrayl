import { ContextLayout } from "guardrayl/internal";
import ts from "typescript";
import type { CheckRule, Diagnostic, Version } from "../../program";
import { createDiagnostic } from "../ast-helpers";

const RULE_NAME = "domain-state";
const FAILS_FROM: Version = "1.0.0";
const FIX =
  "Make it a constant. Keep what changes in the state of an aggregate, and pass it in as an argument.";

interface SharedVariable {
  readonly node: ts.Node;
  readonly name: string;
}

function findTopLevelVariables(sourceFile: ts.SourceFile): SharedVariable[] {
  return sourceFile.statements.flatMap((statement) => {
    if (
      !ts.isVariableStatement(statement) ||
      statement.declarationList.flags & ts.NodeFlags.Const
    ) {
      return [];
    }
    return statement.declarationList.declarations.map((node) => ({
      node,
      name: node.name.getText(sourceFile),
    }));
  });
}

function isChangeableStatic(member: ts.ClassElement): member is ts.PropertyDeclaration {
  const modifiers = ts.isPropertyDeclaration(member) ? (ts.getModifiers(member) ?? []) : [];
  const kinds = modifiers.map(({ kind }) => kind);
  return (
    kinds.includes(ts.SyntaxKind.StaticKeyword) && !kinds.includes(ts.SyntaxKind.ReadonlyKeyword)
  );
}

function findStaticFields(sourceFile: ts.SourceFile): SharedVariable[] {
  return sourceFile.statements
    .filter(ts.isClassDeclaration)
    .flatMap(({ name: className, members }) =>
      members.filter(isChangeableStatic).map((node) => ({
        node,
        name: `${className?.text ?? "default"}.${node.name.getText(sourceFile)}`,
      })),
    );
}

/** A variable of a module lives as long as the process, so one request would change the next. */
export const domainStateRule: CheckRule = (ctx) =>
  ctx.sourceFiles.flatMap((sourceFile): Diagnostic[] => {
    const { fileName } = sourceFile;
    const isPure =
      ContextLayout.parseLocation(fileName, ctx.projectRoot)?.layer === "domain" ||
      ContextLayout.isSharedFile(fileName, ctx.projectRoot);
    if (!isPure) {
      return [];
    }
    return [...findTopLevelVariables(sourceFile), ...findStaticFields(sourceFile)].map(
      ({ node, name }) => ({
        ...createDiagnostic(
          sourceFile,
          node,
          RULE_NAME,
          `"${name}" can change, and is shared by every request.`,
          FIX,
        ),
        failsFrom: FAILS_FROM,
      }),
    );
  });
