import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://127.0.0.1:3100', browserName: 'chromium' },
  webServer: {
    command: 'node src/server.js',
    url: 'http://127.0.0.1:3100/api/health',
    env: { PORT: '3100', HOST: '127.0.0.1', NODE_ENV: 'development', OPENAI_API_KEY: '', OPENAI_MODEL: '' },
    reuseExistingServer: false
  }
});
