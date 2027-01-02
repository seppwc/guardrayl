---
"guardrayl": minor
"@guardrayl/compiler": minor
"@guardrayl/cli": minor
---

- **Breaking:** the `error` of a failed result is now the whole failure, `{ name, data }`, and is what you return to pass it on: `if (!result.ok) return result.error;`. Replace `return result` with that, `result.error` with `result.error.name`, and `result.data` with `result.error.data`. This applies to actions, factories, `tryCreate()` and contracts. HTTP responses, clients and `examples` stay the same.
- **Breaking:** `fail.<name>(payload)` gives that failure too, so it has no `ok`. A function in `domain/` that takes `fail` can return it, or `null` if nothing is wrong: `if (refusal) return refusal;`.
- The rule `thin-run` says so when a handler returns the whole failed result.
