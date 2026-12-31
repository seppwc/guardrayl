---
"@onacea/cli": minor
"@onacea/compiler": minor
"@onacea/typescript-plugin": minor
---

Use the `@onacea/core` of the app, as a peer dependency. If an app updated only `@onacea/core`, a package manager could install a second copy for `onacea check`, which then rejected every failure of an aggregate action with `Expected a result from ok() or fail.<error>()`.
