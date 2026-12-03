import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    include: ["apps/api/test/**/*.test.ts"],
    testTimeout: 60000,
    hookTimeout: 180000,
    fileParallelism: false,
    env: {
      NODE_ENV: "test",
      SESSION_SECRET: "test-only-secret-at-least-thirty-two-characters",
      WEB_ORIGIN: "http://localhost:3000",
      PLATFORM_EMAIL: "platform@test.example",
      PLATFORM_PASSWORD: "Test-only-platform-password-2026!",
    },
    coverage: { reporter: ["text", "json"] },
  },
});
