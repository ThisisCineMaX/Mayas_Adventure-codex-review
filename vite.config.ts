import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative asset paths so the build works inside itch.io's iframe.
  base: './',
  server: { port: 5173, open: false },
  // Phaser alone is ~1.4 MB minified; don't warn about it.
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 2000 },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
