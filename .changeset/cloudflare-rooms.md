---
"@guardrayl/cloudflare": minor
"guardrayl": minor
---

Run live rooms, such as games or shared documents, on Cloudflare.

- Adds `@guardrayl/cloudflare`. `room(app)` runs an app in a Durable Object for each room. Clients call operations over a WebSocket, and watch queries, which the room runs again for each person after every change. Timers run commands later, and `presence` tells the app who comes and goes.
- Adds `connectOperations(app)` and `authenticateWithSession(session)` to `guardrayl/runtime`, for packages that run operations without HTTP.
