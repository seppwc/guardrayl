---
"@guardrayl/cli": minor
---

`guardrayl check --watch` checks the project again when its files change. `guardrayl dev` now runs the rules beside the app, and prints problems with `[guardrayl check]` in front. It does not run the examples; `--no-check` turns the rules off. `guardrayl check --no-examples` runs only the rules, as does `check({ runExamples: false })` of `ProjectChecker`.
