import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    exclude: ['node_modules', 'dist'],
    reporters: ['verbose'],
    testTimeout: 30000,
    setupFiles: ['./src/test-setup.ts'],
  },
});
