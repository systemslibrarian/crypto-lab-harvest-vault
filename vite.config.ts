/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import pyodideAssets from 'crypto-lab-hidden-bit/vite-pyodide';
import pythonKit from 'crypto-lab-hidden-bit/vite-python-kit';

export default defineConfig({
  base: '/crypto-lab-harvest-vault/',
  worker: { format: 'es' as const },
  plugins: [
    pyodideAssets(),
    pythonKit({ directory: 'python', fileName: 'harvest-vault-python-kit.zip', prefix: 'harvest-vault-python-kit' }),
  ],
  test: {
    // Unit tests only — the Playwright a11y suite lives in e2e/ and must not be
    // collected by vitest (it needs a browser + running preview server).
    include: ['src/**/*.test.ts'],
    exclude: ['e2e/**', 'node_modules/**', 'dist/**'],
    environment: 'node',
  },
});
