import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// configuracion de vitest para tests unitarios, componentes react y cobertura v8
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}", "tests/**/*.test.{ts,tsx}"],
    setupFiles: ["./tests/setup-dom.ts"],
    clearMocks: true,
    restoreMocks: true,
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "lcov"],
      reportsDirectory: "./coverage",
      include: [
        "src/lib/**/*.ts",
        "src/actions/**/*.ts",
        "src/data/**/*.ts",
        "src/app/sitemap.ts",
        "src/app/robots.ts",
        "src/components/**/*.{ts,tsx}",
      ],
      exclude: ["**/*.d.ts", "src/types/**"],
    },
  },
});
