import { defineConfig } from "vitest/config";

const TEST_DB =
  process.env.TEST_DATABASE_URL ??
  "postgresql://nowmates:nowmates_dev@localhost:5432/nowmates_test";
process.env.TEST_DATABASE_URL = TEST_DB;

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    globalSetup: ["tests/global-setup.ts"],
    setupFiles: ["tests/setup.ts"],
    fileParallelism: false, // all files share one database
    testTimeout: 15_000,
    hookTimeout: 30_000,
    env: {
      NODE_ENV: "test",
      DATABASE_URL: TEST_DB,
      JWT_SECRET: "test-secret-test-secret-test-secret-1234",
      ADMIN_API_KEY: "test-admin-key-test-admin-key-12345678",
      LOG_LEVEL: "silent",
    },
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/server.ts"],
    },
  },
});