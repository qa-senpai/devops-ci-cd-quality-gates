import { defineConfig } from '@playwright/test';
import { baseURL } from './app/config/env';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
  use: { baseURL, trace: 'retain-on-failure' },
  webServer: process.env.BASE_URL ? undefined : {
    command: 'node src/server.js',
    env: { PORT: new URL(baseURL).port },
    url: baseURL,
  },
});
