import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['__tests__/**/*.test.ts', 'tests/**/*.test.ts'],
    exclude: ['node_modules', 'dist'],
    alias: {
      '@/': new URL('./lib/', import.meta.url).pathname,
      'whisper.rn': new URL('./__mocks__/whisper.rn.ts', import.meta.url).pathname,
      'llama.rn': new URL('./__mocks__/llama.rn.ts', import.meta.url).pathname,
      'react-native-fs': new URL('./__mocks__/react-native-fs.ts', import.meta.url).pathname,
      'react-native': new URL('./__mocks__/react-native.ts', import.meta.url).pathname,
    },
  },
});
