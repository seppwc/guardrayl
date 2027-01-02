---
"guardrayl": minor
---

Make rules that change several things easier to write.

- `strategy()` takes `params`, for what only some of its variants need. Pick a variant of such a strategy with its parameters, as in `Discount.use({ kind: "percentage", percent: 10 }, order)`.
- `replace()` of an entity takes several entities at once, as in `Account.replace(accounts, from, to)`.
- A method of an entity or a value can return the changed one together with something else, such as `{ account, taken }`, and TypeScript then knows its fields and methods.
