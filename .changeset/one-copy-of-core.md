---
"@guardrayl/cli": minor
"@guardrayl/compiler": minor
"@guardrayl/typescript-plugin": minor
---

Use the `guardrayl` of the app, as a peer dependency. If an app updated only `guardrayl`, a package manager could install a second copy for `guardrayl check`, which then rejected every failure of an aggregate action with `Expected a result from ok() or fail.<error>()`.
