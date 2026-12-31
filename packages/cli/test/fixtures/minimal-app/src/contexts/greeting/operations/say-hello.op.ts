import { query, t } from "@guardrayl/core";

export const sayHello = query({
  access: "public",
  schema: {
    input: t.object({
      name: t.string(),
    }),
    output: t.object({
      greeting: t.string(),
    }),
    errors: {},
  },
  uses: {},
  async run({ input, ok }) {
    return ok({ greeting: `Hello, ${input.name}` });
  },
  examples: [
    {
      name: "greets by name",
      input: { name: "Guardrayl" },
      expect: {
        output: { greeting: "Hello, Guardrayl" },
      },
    },
  ],
});
