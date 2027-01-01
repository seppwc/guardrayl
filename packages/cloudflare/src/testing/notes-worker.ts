import { fileURLToPath } from "node:url";
import { app, command, createCookieSession, defineRoles, page, query, t } from "guardrayl";
import { appWorker, roomWorker } from "../index";

const roles = defineRoles("member");
const MAX_BODY_BYTES = 1_000;
const BUSY_ADDRESS = "203.0.113.9";
const examples = [{ name: "rejects", input: {} as never, expect: { error: "invalidInput" } }] as const;

const signIn = command({
  access: "public",
  schema: {
    input: t.object({ name: t.string() }),
    output: t.object({ id: t.string(), role: t.string() }),
    errors: {},
  },
  uses: {},
  run: async ({ input, ok }) => ok({ id: input.name, role: "member" }),
  examples,
});

const echo = query({
  access: "public",
  schema: {
    input: t.object({ text: t.string() }),
    output: t.object({ text: t.string() }),
    errors: {},
  },
  uses: {},
  run: async ({ input, ok }) => ok({ text: input.text }),
  examples,
});

const home = page({
  access: roles.any("member"),
  input: t.object({}),
  data: t.object({ name: t.string() }),
  errors: {},
  uses: {},
  load: ({ actor, ok }) => ok({ name: actor.id }),
  template: new URL("./home.html", import.meta.url),
  examples: [{ name: "needs a session", input: {}, expect: { error: "unauthenticated" } }],
});

const notes = app({
  contexts: {
    operations: { "notes.signIn": signIn, "notes.echo": echo },
    pages: { "notes.home": home },
  },
  session: createCookieSession({ secret: "a secret that is only used in tests" }),
  sessionCommands: { signIn: "notes.signIn" },
  publicDir: fileURLToPath(new URL("./public", import.meta.url)),
  rateLimit: ({ clientAddress }) =>
    clientAddress === BUSY_ADDRESS ? { retryAfterSeconds: 60 } : null,
  maxBodyBytes: MAX_BODY_BYTES,
});

const rooms = roomWorker((env: { readonly ROOM: DurableObjectNamespace }) => env.ROOM, appWorker(notes));
const signInWorker = appWorker(notes, { operations: ["notes.signIn"] });

/** Requests to the host `sign-in.example` only reach a part of the app. */
export default {
  fetch(request: Request, env: Parameters<typeof rooms.fetch>[1]): Promise<Response> {
    const { hostname } = new URL(request.url);
    return hostname === "sign-in.example" ? signInWorker.fetch(request) : rooms.fetch(request, env);
  },
};
