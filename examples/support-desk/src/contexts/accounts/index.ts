import { contract } from "@guardrayl/core";
import { findAccountSchema } from "./schemas.ts";

export const Accounts = contract("accounts", {
  methods: { find: findAccountSchema },
});
