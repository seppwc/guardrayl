---
"guardrayl": minor
"@guardrayl/compiler": minor
"@guardrayl/cli": minor
---

Make rules that change several things easier to write.

- **Breaking:** `strategy()` now defines one way to decide, with `decide` instead of `variants`. It can have `params` of its own. Make a strategy of each variant, and call it as `FlatRate.decide(order)`.
- New: `registry()` lists strategies, and gives you one by name, as in `ShippingPlans.get(customer.state.shipping).decide(order)`. It replaces `use()`, and its `choice` schema replaces `variant`. A stored choice is now an object, such as `{ kind: "flatRate" }`, instead of a name. Update names that you have stored.
- `replace()` of an entity takes several entities at once, as in `Account.replace(accounts, from, to)`.
- A method of an entity or a value can return the changed one together with something else, such as `{ account, taken }`, and TypeScript then knows its fields and methods.
