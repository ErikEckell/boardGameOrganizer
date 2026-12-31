import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const LOCAL_API_URL = 'http://127.0.0.1:8000';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { '/api': LOCAL_API_URL },
  },
  preview: {
    proxy: { '/api': LOCAL_API_URL },
  },
  test: {
    environment: 'jsdom',
    // Each worker creates the simulated browser once, and files stay isolated from each other.
    pool: 'vmThreads',
    setupFiles: './src/test/setup.ts',
    // The first test of a file also loads its page, which is slow when the computer is busy.
    testTimeout: 20_000,
  },
});
