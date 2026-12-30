import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: /(routing|lab-buttons|lab-unlock-workerd|spa-nav-workerd|placement)\.spec\.mjs/,
  timeout: 120000,
  fullyParallel: false,
  reporter: [['list']],
  use: {
    headless: true,
    viewport: { width: 1280, height: 800 }
  }
});
