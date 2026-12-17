import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vitest/config';

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      // The plugin requires 'mailspring-exports' at runtime; in tests that
      // resolves to our stub instead.
      'mailspring-exports': path.join(root, 'specs/support/mailspring-exports-stub.js'),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['specs/**/*-spec.jsx', 'specs/**/*-spec.js'],
  },
});
