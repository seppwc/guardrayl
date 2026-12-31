---
"@guardrayl/core": minor
"@guardrayl/compiler": minor
"@guardrayl/cli": minor
"@guardrayl/postgres": minor
---

**Breaking:** Rename policies to subscribers. In domain-driven design, a policy often means a business rule, which belongs in `domain/`.

- `subscriber()` replaces `policy()`, and `SubscriberDispatcher` replaces `PolicyDispatcher`. The types, `isPolicy()`, and `ContextLayout.parsePolicyPath()` are renamed in the same way.
- Move `policies/<name>.policy.ts` to `subscribers/<name>.subscriber.ts`. `loadContexts()` and `guardrayl check` reject the old folder.
- `subscribers` replaces `policies` in what `loadContexts()` returns, and in `app({ contexts })`.
- `guardrayl new subscriber` replaces `guardrayl new policy`.
- `onError` receives `subscriber:<EventName>` as the name of the call.
