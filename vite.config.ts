import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative base so the static build works under any sub-path (e.g. GitHub Pages).
  base: './',
  build: {
    target: 'es2022',
    // globe.gl ships every layer type plus three.js (~2 MB min, ~580 KB gzip); see SPEC §7.4.
    chunkSizeWarningLimit: 2200,
    rolldownOptions: {
      output: {
        // Separate vendor chunk: app/content updates do not invalidate the cached globe engine.
        codeSplitting: { groups: [{ name: 'vendor', test: /node_modules/ }] },
      },
    },
  },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
