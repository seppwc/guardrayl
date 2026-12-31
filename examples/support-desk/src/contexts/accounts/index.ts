import { contract } from "guardrayl";
import { findAccountSchema } from "./schemas.ts";

export const Accounts = contract("accounts", {
  methods: { find: findAccountSchema },
});
