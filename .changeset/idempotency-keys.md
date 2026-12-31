---
"@guardrayl/core": minor
"@guardrayl/postgres": minor
"@guardrayl/rpc-client": minor
---

Repeat a command safely with an `Idempotency-Key`.

- `app({ idempotency })` remembers the output of a command in its transaction, and returns it when the key is used again. Without a store, a command with a key gets a `400`.
- Adds `postgresIdempotency()` to `@guardrayl/postgres`.
- Calls of the typed client accept `{ idempotencyKey }`.
