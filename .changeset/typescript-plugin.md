---
"@guardrayl/typescript-plugin": minor
"@guardrayl/compiler": minor
"@guardrayl/cli": minor
---

Add `@guardrayl/typescript-plugin`, which shows the problems that `guardrayl check` finds in editors that use the language server of TypeScript 5.9 or 6.

Diagnostics have an `endLine` and `endColumn`, also in `guardrayl check --json`. `checkProgram()` of the compiler runs the built-in rules on a program that exists already.
