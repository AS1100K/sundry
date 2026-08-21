import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    // Testcontainers pulls/starts a real Postgres — give it room.
    testTimeout: 60_000,
    hookTimeout: 60_000
  }
})
