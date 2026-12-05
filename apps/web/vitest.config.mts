import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { alias: { '@': path.dirname(fileURLToPath(import.meta.url)) } },
  test: {
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    include: [
      'domain/**/*.test.ts',
      'data/**/*.test.ts',
      'lib/**/*.test.ts',
      'components/**/*.test.tsx',
    ],
  },
});
