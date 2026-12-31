---
"@guardrayl/compiler": minor
"@guardrayl/cli": minor
---

Configure the rules of `guardrayl check` in a `guardrayl.config.json` in the root of the project: `{ "rules": { "thin-run": "off", "import-paths": "warn" } }`. The file can have comments. Every rule is on by default, and `typescript` and `context-layout` always are. The check names the rules that are off, also in the `disabledRules` of `--json`. `loadProjectConfig()` of the compiler reads the file. Each diagnostic now has a `severity`.
