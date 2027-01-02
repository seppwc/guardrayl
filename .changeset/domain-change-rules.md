---
"@guardrayl/compiler": minor
"@guardrayl/cli": minor
---

Find domain rules that `guardrayl check` could not prove. These only warn until version 1.0.0.

- `adapter-decisions` finds adapters that change the domain, which no example runs.
- `domain-state` finds variables in `domain/` and `src/shared/` that requests would share.
- `domain-loops` also compares folders deeper in `domain/`, such as `domain/game/button/` and `domain/game/round/`.
