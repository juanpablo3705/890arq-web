import path from "node:path";
import { defineConfig } from "vitest/config";

// configuracion de vitest alineada al alias @ de tsconfig.json
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
    clearMocks: true,
    restoreMocks: true,
  },
});
