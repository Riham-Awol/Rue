import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
      'server-only': path.resolve(import.meta.dirname, 'tests/unit/server-only-stub.js'),
    },
  },
  test: { include: ['tests/unit/**/*.test.js'], environment: 'node' },
});
