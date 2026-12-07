import { defineConfig } from "vitest/config";

process.loadEnvFile(".env");

export default defineConfig({
  test: {
    setupFiles: ["test/setup.ts"],
    fileParallelism: false,
  },
});
