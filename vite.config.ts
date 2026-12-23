import tailwindcss from '@tailwindcss/vite';
import { devtools } from '@tanstack/devtools-vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'fs';
import path from 'path';
import { defaultExclude, defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    devtools({
      removeDevtoolsOnBuild: true,
    }),
    react(),
    tailwindcss(),
  ],
  define: {
    // package.json version, shown in the hidden character .json debug view (#321).
    __APP_VERSION__: JSON.stringify(
      (JSON.parse(readFileSync(path.resolve(__dirname, 'package.json'), 'utf8')) as { version: string }).version
    ),
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    port: 5173,
    open: true,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
    restoreMocks: true,
    // Placeholders so src/lib/supabase.ts can load without a .env.local (e.g. in CI).
    // Tests that talk to Supabase mock the client; these values are never used for requests.
    env: {
      VITE_SUPABASE_URL: 'http://localhost:43321',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'test-publishable-key',
    },
    exclude: [...defaultExclude, '**/.claude/worktrees/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      include: ['src/lib/**', 'src/hooks/**'],
      exclude: ['src/lib/query-client.ts', 'src/lib/i18n.ts'],
    },
  },
});
