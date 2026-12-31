---
"@guardrayl/core": minor
"@guardrayl/compiler": minor
"@guardrayl/cli": minor
---

Share a context with other apps.

- `contextPackage()` in the `package.ts` of a context says which ports an app must implement, and what it can set.
- An app adds it with the option `packages` of `app()`: `billing({ name: "billing", options, adapters })`. The `name` decides the URLs, so an app can rename a context.
- `guardrayl build --context billing` compiles a context to JavaScript with type declarations, to publish it. `buildContextPackage()` in `@guardrayl/compiler` does the same.
- `@guardrayl/core` exports the types that its functions return, such as `EventDefinition`, `AggregateDefinition`, `Ok`, and `Err`. Without them, TypeScript could not write declarations for your definitions.
- `guardrayl check` allows `package.ts`, and lets subscribers and sagas import the contract of a package.
