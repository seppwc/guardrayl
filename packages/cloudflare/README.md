# `@guardrayl/cloudflare`

Runs a Guardrayl app on Cloudflare Workers, and live rooms, such as games or shared documents, on Durable Objects.

> Available on `main`; not yet included in the latest published release.

## An app

```ts
// src/server.ts
import { appWorker } from "@guardrayl/cloudflare";
import { visitors } from "./app.ts";

export default appWorker(visitors);
```

- `appWorker(app)` — serves the whole app: operations, pages, sessions, and public files
- `appWorker(app, { contexts, operations, pages })` — serves only these contexts, and single operations and pages

It stores events in an `outbox`, but never runs a relay. Pages and public files need a few lines in `wrangler.json`. See [Cloudflare Workers](../../apps/docs/pages/docs/production/cloudflare.mdx).

## Live rooms

```ts
// src/server.ts
import { room, roomWorker } from "@guardrayl/cloudflare";
import { quiz } from "./app.ts";

export const QuizRoom = room(quiz, {
  migrations: ["CREATE TABLE games (id TEXT PRIMARY KEY, state TEXT NOT NULL)"],
  timerActor: { id: "timer", role: "timer" },
  presence: { joined: "quiz.markHere", left: "quiz.markAway" },
  deleteAfterIdleMs: 2 * 60 * 60 * 1000,
});

export default roomWorker((env: Env) => env.QUIZ_ROOM);
```

- `room(app, options)` — creates the class of a Durable Object. Clients call operations over a WebSocket, and watch queries, which run again for each person after every change
- `roomWorker(namespaceOf, fallback?)` — connects WebSockets for `/rooms/<id>` to the room with that ID. `fallback`, such as `appWorker(app)`, answers all other requests
- `currentRoom()` — gives adapters the `id`, the SQLite database (`sql`), and the `timers` of their room

See [Live Rooms on Cloudflare](../../apps/docs/pages/docs/production/cloudflare-rooms.mdx).

## Requirements

Both need the compatibility flag `nodejs_compat`, and run the output of `guardrayl build`.
