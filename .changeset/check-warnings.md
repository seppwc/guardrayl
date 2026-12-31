---
"@guardrayl/compiler": minor
"@guardrayl/cli": minor
---

Let rules warn before they fail. A diagnostic with `failsFrom: "2.0.0"` does not fail `guardrayl check`, which prints it as a warning and still runs the examples. From that version on, it fails.
