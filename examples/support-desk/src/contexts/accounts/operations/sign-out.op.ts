import { command, t } from "guardrayl";

export const signOut = command({
  access: "public",
  schema: {
    input: t.object({}),
    output: t.object({}),
    errors: {},
  },
  uses: {},
  run: ({ ok }) => ok({}),
  examples: [{ name: "signs out", input: {}, expect: { output: {} } }],
});
