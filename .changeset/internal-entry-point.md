---
"@guardrayl/core": minor
"@guardrayl/cli": minor
"@guardrayl/compiler": minor
"@guardrayl/typescript-plugin": minor
---

**Breaking:** `@guardrayl/core` no longer exports what only the compiler and the CLI use: `ContextLayout`, `SiteLayout`, `ImportAliases`, `CONTEXT_FOLDERS`, `parseTemplate`, `TemplateError`, `readAppInfo`, `OperationMethod`, and the types that belong to them. They are in `@guardrayl/core/internal`, which can change in any release. For your own checks, write a [rule](https://github.com/seppwc/onacea/blob/main/apps/docs/pages/docs/tools/team-rules.mdx) with `@guardrayl/core/rules`.

The CLI, the compiler, and the TypeScript plugin now need exactly the same version of `@guardrayl/core`.
