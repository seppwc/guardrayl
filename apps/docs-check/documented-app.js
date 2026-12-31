import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DOCS_DIR = fileURLToPath(new URL("../docs/pages/docs", import.meta.url));
/** Inside this package, so that the apps can import its dependencies. */
const APPS_DIR = fileURLToPath(new URL("./.apps", import.meta.url));
const CODE_BLOCK = /```\w+ filename="([^"]+)"[^\n]*\n([\s\S]*?)```/g;
const DELETE_COMMAND = /^rm (src\/.+)$/gm;
const TSCONFIG_PAGE = "getting-started";
const TSCONFIG = "tsconfig.json";

function readPage(page) {
  return readFileSync(join(DOCS_DIR, `${page}.mdx`), "utf8");
}

function readFiles(page) {
  return [...readPage(page).matchAll(CODE_BLOCK)].map(([, path, content]) => ({ path, content }));
}

function readDeletedPaths(page) {
  return [...readPage(page).matchAll(DELETE_COMMAND)].flatMap(([, paths]) => paths.split(" "));
}

function writeFiles(appDir, files) {
  for (const { path, content } of files) {
    const target = join(appDir, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
}

/**
 * Writes the files that a reader has after following `pages` in order, and
 * returns the directory. A later version of a file replaces an earlier one, and
 * the files that a page deletes with `rm` are gone.
 */
export function createDocumentedApp(name, pages) {
  const appDir = join(APPS_DIR, name);
  rmSync(appDir, { recursive: true, force: true });

  writeFiles(appDir, readFiles(TSCONFIG_PAGE).filter(({ path }) => path === TSCONFIG));
  for (const page of pages) {
    writeFiles(appDir, readFiles(page));
    for (const path of readDeletedPaths(page)) rmSync(join(appDir, path));
  }
  writeFileSync(join(appDir, "package.json"), JSON.stringify({ name, type: "module" }));
  return appDir;
}
