import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'node',
    globalSetup: ['./vitest.global-setup.ts'],
    setupFiles: ['./vitest.setup.ts'],
    include: ['tests/**/*.spec.ts'],
    // One local database, so run test files one at a time.
    fileParallelism: false,
    // Load the app once and share it across test files, instead of reloading Payload and its
    // database for every file. Over half the run went on that reloading. Files already share
    // one database, so each must leave it as it found it (drop any table it adds).
    isolate: false,
  },
})
