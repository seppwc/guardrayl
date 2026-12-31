import { t } from "@guardrayl/core";

export const findAccountSchema = {
  input: t.object({ accountId: t.string() }),
  output: t.nullable(t.object({ id: t.string(), displayName: t.string() })),
  errors: {},
};
