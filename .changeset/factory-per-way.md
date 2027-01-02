---
"guardrayl": minor
"@guardrayl/compiler": minor
"@guardrayl/cli": minor
---

- **Breaking:** `factory()` now defines one way to create one aggregate. It has an `input` schema, and its `create` returns the first state, like an action, instead of calling `create.Order(state)`. Make a factory of each method, and call it as `NewOrder.create({ id })`.
- `registry()` can pick a factory by name too, if the factories create the same aggregate.
- **Breaking:** the rule `single-create` is gone, because a factory can no longer create two kinds of aggregate. Remove it from `rules` in your config.
