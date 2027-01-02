---
"guardrayl": minor
"@guardrayl/cli": minor
---

- Aggregates, factories, strategies, guards, values and entities can have `examples`, which `guardrayl check` runs. An aggregate has them by action: `examples: { place: [{ name, given, input, expect: { state, events } }] }`.
- **Breaking:** the examples of commands and subscribers no longer have `expect.events`. Check an event in the examples of the aggregate or factory that emits it, and delete it here.
- `guardrayl check` warns about an action, a factory, a strategy or a guard without an example, and about an error of an aggregate or a factory that no example expects. `runExamples()` returns these names as `withoutExamples`.
