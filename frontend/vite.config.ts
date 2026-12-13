import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

import { readApiUrl } from './src/lib/apiUrl';

export default defineConfig(({ mode }) => {
  // Vitest sets its own address below.
  if (mode !== 'test') readApiUrl(loadEnv(mode, '.').VITE_API_URL);

  return {
    plugins: [react(), tailwindcss()],
    server: { port: 5173, strictPort: true },
    preview: { port: 5173, strictPort: true },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: './src/test/setup.ts',
      restoreMocks: true,
      env: { VITE_API_URL: 'http://api.test/api' },
      coverage: {
        include: ['src/**/*.{ts,tsx}'],
        exclude: ['src/main.tsx', 'src/test/**', 'src/**/*.test.{ts,tsx}'],
        reporter: ['text', 'lcov'],
      },
    },
  };
});
