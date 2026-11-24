import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    exclude: ['dist/**', 'node_modules/**'],
    environment: 'node',
    setupFiles: ['./src/test/setup-env.ts'],
  },
})
