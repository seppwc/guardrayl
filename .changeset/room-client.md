---
"@guardrayl/rpc-client": minor
"@guardrayl/cli": minor
---

Connect to live rooms from a browser.

- Adds `createRoomClient<Api>({ url, authorization })` to `@guardrayl/rpc-client`. It calls operations and watches queries of a `room()`, and comes back by itself after a lost connection.
- `guardrayl rpc-types --file openapi.json` reads what `guardrayl openapi` printed, for an app that does not serve `/openapi.json`.
