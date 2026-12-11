
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    clearMocks: true,
    restoreMocks: true,
    coverage: {
      include: ["src/domain/**/*.ts"],
      exclude: ["src/domain/**/*.d.ts"],
    },
  },
});
