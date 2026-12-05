import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { alias: { '@': path.resolve(__dirname) } },
  test: {
    globals: true,
    include: ['domain/**/*.test.ts', 'data/**/*.test.ts', 'lib/**/*.test.ts'],
  },
});
