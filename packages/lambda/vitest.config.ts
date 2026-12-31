import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    name: "@guardrayl/lambda",
    environment: "node",
  },
});
