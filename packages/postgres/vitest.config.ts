import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    name: "@guardrayl/postgres",
    environment: "node",
  },
});
