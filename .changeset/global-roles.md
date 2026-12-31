---
"@guardrayl/core": minor
"@guardrayl/compiler": minor
"@guardrayl/cli": minor
---

Share roles between contexts.

- **Breaking:** `defineRoles()` belongs in `src/access/roles.ts`. `guardrayl check` rejects it in a context, with the new rule `global-roles`. Move the file there, and change its imports.
- `access/`, `operations/`, `pages/`, and `adapters/` of every context may import that file.
