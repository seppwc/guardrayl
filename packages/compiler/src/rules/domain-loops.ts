import { relative, sep } from "node:path";
import { ContextLayout } from "guardrayl/internal";
import type ts from "typescript";
import type { CheckRule, RuleContext, Version } from "../program";
import { createDiagnostic, findModuleReferences, resolveImportTarget } from "./ast-helpers";
import { findDependencyLoops, type Dependency } from "./dependency-loops";

const RULE_NAME = "domain-loops";
const FAILS_FROM: Version = "1.0.0";
const DOMAIN_FILE = /^src\/contexts\/[^/]+\/domain\/(.+)$/;

interface DomainFile {
  readonly context: string;
  /** The folders in `domain/` on the way to the file, from the outside in. */
  readonly folders: readonly string[];
}

/** Two folders next to each other, in `parent`, which is `domain` or a folder in it. */
interface FolderDependency extends Dependency {
  readonly context: string;
  readonly parent: string;
}

function parseDomainFile(filePath: string, { projectRoot }: RuleContext): DomainFile | null {
  const location = ContextLayout.parseLocation(filePath, projectRoot);
  const path = relative(projectRoot, filePath).split(sep).join("/");
  const pathInDomain = DOMAIN_FILE.exec(path)?.[1];
  return location && pathInDomain !== undefined
    ? { context: location.context, folders: pathInDomain.split("/").slice(0, -1) }
    : null;
}

/** Where the ways to two files part: the folders there, or `null` if a file is directly there. */
function findNeighbours(
  from: DomainFile,
  to: DomainFile,
): Pick<FolderDependency, "parent" | "from" | "to"> | null {
  const index = from.folders.findIndex((folder, depth) => folder !== to.folders[depth]);
  const fromFolder = from.folders[index];
  const toFolder = to.folders[index];
  return fromFolder !== undefined && toFolder !== undefined
    ? {
        parent: ["domain", ...from.folders.slice(0, index)].join("/"),
        from: fromFolder,
        to: toFolder,
      }
    : null;
}

/** The first import of each neighbouring folder, by context and the folder that both are in. */
function findFolderDependencies(ctx: RuleContext): readonly (readonly FolderDependency[])[] {
  const byParent = new Map<string, FolderDependency[]>();

  function addDependencies(sourceFile: ts.SourceFile, from: DomainFile): void {
    for (const { node, specifier } of findModuleReferences(sourceFile)) {
      const target = specifier && resolveImportTarget(specifier, sourceFile.fileName, ctx);
      const to = target ? parseDomainFile(target, ctx) : null;
      const neighbours = to?.context === from.context ? findNeighbours(from, to) : null;
      if (!neighbours) {
        continue;
      }
      const key = `${from.context}/${neighbours.parent}`;
      const dependencies = byParent.get(key) ?? [];
      byParent.set(key, dependencies);
      if (
        !dependencies.some((known) => known.from === neighbours.from && known.to === neighbours.to)
      ) {
        dependencies.push({ sourceFile, node, context: from.context, ...neighbours });
      }
    }
  }

  for (const sourceFile of ctx.sourceFiles) {
    const from = parseDomainFile(sourceFile.fileName, ctx);
    if (from) {
      addDependencies(sourceFile, from);
    }
  }
  return [...byParent.values()];
}

/** Folders that need each other are one group of concepts, or have something in the wrong place. */
export const domainLoopsRule: CheckRule = (ctx) =>
  findFolderDependencies(ctx).flatMap((dependencies) =>
    findDependencyLoops(dependencies).map(({ sourceFile, node, path, context, parent }) => ({
      ...createDiagnostic(
        sourceFile,
        node,
        RULE_NAME,
        `Folders in ${parent}/ of "${context}" import each other in a loop: ${path.join(" → ")}.`,
        "Let them depend on each other in one direction: move what both need to one of them or to another folder, or merge them.",
      ),
      failsFrom: FAILS_FROM,
    })),
  );
