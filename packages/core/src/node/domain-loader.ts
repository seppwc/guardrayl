import { readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { isGuard, type GuardDefinition } from "../application/access/guard";
import {
  ContextLayout,
  kebabToCamel,
  MODULE_FILE_PATTERN,
  NON_SOURCE_MODULE_PATTERN,
  normalizePath,
} from "../layout/layout";
import { isDomainDefinition, type DomainDefinition } from "../testing/domain-examples";

const SHARED_FOLDER = "src/shared/";

/** Keyed by `<context>.<exportName>`, or `shared.<exportName>` for those in `src/shared/`. */
export type LoadedDomain = Readonly<Record<string, DomainDefinition | GuardDefinition>>;

/** The first part of the name of what `path` defines, or `null` if it defines no rules. */
function getOwnerOf(path: string): string | null {
  if (!MODULE_FILE_PATTERN.test(path) || NON_SOURCE_MODULE_PATTERN.test(path)) {
    return null;
  }
  if (path.startsWith(SHARED_FOLDER)) {
    return "shared";
  }
  const location = ContextLayout.parseLocation(path);
  return location?.layer === "domain" || location?.layer === "access"
    ? kebabToCamel(location.context)
    : null;
}

/**
 * Imports everything that a project exports from `domain/`, `access/` and `src/shared/` and that
 * can have examples. An app does not need this to run.
 */
export async function loadDomain(projectRoot: string): Promise<LoadedDomain> {
  const sourceDir = resolve(projectRoot, "src");
  const definitions = new Map<string, DomainDefinition | GuardDefinition>();
  const seen = new Set<unknown>();

  for (const file of (await readdir(sourceDir, { recursive: true })).sort()) {
    const path = normalizePath(join("src", file));
    const owner = getOwnerOf(path);
    if (owner === null) {
      continue;
    }
    const exports = (await import(pathToFileURL(join(sourceDir, file)).href)) as object;
    for (const [exportName, definition] of Object.entries(exports)) {
      // A module can export what another one defines.
      if (seen.has(definition) || !(isDomainDefinition(definition) || isGuard(definition))) {
        continue;
      }
      seen.add(definition);
      const name = `${owner}.${exportName}`;
      definitions.set(definitions.has(name) ? `${name} (${path})` : name, definition);
    }
  }
  return Object.fromEntries(definitions);
}
