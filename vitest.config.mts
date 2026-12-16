import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    environmentOptions: { jsdom: { url: "http://localhost/" } },
    globals: true,
    include: ["src/__tests__/**/*.test.ts", "tests/**/*.test.ts"],
    coverage: { include: ["src/*.ts"], reporter: ["text-summary"] },
  },
});
