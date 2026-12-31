---
"@guardrayl/core": minor
"@guardrayl/compiler": minor
"@guardrayl/cli": minor
---

Prove that a subscriber works with `examples`, as for a command. `expect.calls` lists the calls of its write ports, and `expect.saved` the aggregate that it saves. `guardrayl check` runs them, and so does `runExamples()`.

`thin-run` now also checks the `run()` of a subscriber, where an `if` may only `return` or `throw`. It fails `guardrayl check` from version 1.0.0.
