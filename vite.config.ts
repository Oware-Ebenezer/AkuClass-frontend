import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import tailwindcss from '@tailwindcss/vite'

// Production builds never contain the sample data: every fixtures import becomes an empty stub.
// USE_FIXTURES (services/apiClient.ts) is already false there, so the stub is never loaded.
const noSampleData: Plugin = {
  name: 'no-sample-data',
  apply: 'build',
  enforce: 'pre',
  resolveId: (source) => (/(^|\/)fixtures\//.test(source) ? '\0no-sample-data' : null),
  load: (id) => (id === '\0no-sample-data' ? "throw new Error('Sample data is not available in production.')" : null),
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [noSampleData, react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    // Tests set their own values, so a developer's .env cannot change the outcome.
    env: { VITE_USE_FIXTURES: 'false', VITE_API_BASE_URL: 'http://api.test/api/v1' },
  },
})
