# `@guardrayl/cloudflare`

Runs a Guardrayl app for live rooms, such as games or shared documents, on Cloudflare Durable Objects.

> Available on `main`; not yet included in the latest published release.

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
- `roomWorker(namespaceOf)` — connects WebSockets for `/rooms/<id>` to the room with that ID
- `currentRoom()` — gives adapters the `id`, the SQLite database (`sql`), and the `timers` of their room

It needs the compatibility flag `nodejs_compat`, and runs the output of `guardrayl build`.

See [Live Rooms on Cloudflare](../../apps/docs/pages/docs/production/cloudflare-rooms.mdx).
