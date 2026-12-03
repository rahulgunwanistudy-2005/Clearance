import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// The tests import the same files the Lens imports. There is no second copy.
const repo = fileURLToPath(new URL("..", import.meta.url));

export default defineConfig({
  root: repo,
  cacheDir: "tools/node_modules/.vite",
  // Core is plain TypeScript, so use fixed settings rather than any tsconfig
  // Lens Studio may generate at the project root.
  esbuild: { tsconfigRaw: { compilerOptions: { target: "es2021" } } },
  test: {
    include: ["tools/test/**/*.test.ts", "Assets/Scripts/Core/**/*.test.ts"],
    passWithNoTests: true,
    testTimeout: 120000,
    coverage: {
      // The v8 provider, given by path because vitest looks for it under the repo root.
      provider: "custom",
      customProviderModule: fileURLToPath(new URL("./node_modules/@vitest/coverage-v8/dist/index.js", import.meta.url)),
      all: true,
      include: ["**/Core/**"],
      exclude: ["**/*.test.ts"],
      reportsDirectory: "tools/coverage",
      reporter: ["text", "json-summary"],
      allowExternal: true,
      thresholds: { lines: 95 },
    },
  },
});
