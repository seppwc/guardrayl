import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    name: "@guardrayl/cloud-function",
    environment: "node",
  },
});
