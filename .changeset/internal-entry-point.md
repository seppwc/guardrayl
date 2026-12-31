---
"@onacea/core": minor
"@onacea/cli": minor
"@onacea/compiler": minor
"@onacea/typescript-plugin": minor
---

**Breaking:** `@onacea/core` no longer exports what only the compiler and the CLI use: `ContextLayout`, `SiteLayout`, `ImportAliases`, `CONTEXT_FOLDERS`, `parseTemplate`, `TemplateError`, `readAppInfo`, `OperationMethod`, and the types that belong to them. They are in `@onacea/core/internal`, which can change in any release. For your own checks, write a [rule](https://github.com/seppwc/onacea/blob/main/apps/docs/pages/docs/tools/team-rules.mdx) with `@onacea/core/rules`.

The CLI, the compiler, and the TypeScript plugin now need exactly the same version of `@onacea/core`.
