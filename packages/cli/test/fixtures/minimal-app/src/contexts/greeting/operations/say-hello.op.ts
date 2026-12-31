import { query, t } from "@onacea/core";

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
      input: { name: "Onacea" },
      expect: {
        output: { greeting: "Hello, Onacea" },
      },
    },
  ],
});
