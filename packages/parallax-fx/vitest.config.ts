import { defineConfig } from 'vitest/config';

// Kept apart from vite.config.ts so the declaration rollup plugin does not run
// on every test invocation.
export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts'],
    // The engine and the pointer store are module level singletons, so tests
    // that share a worker would leak state into each other.
    isolate: true,
  },
});
