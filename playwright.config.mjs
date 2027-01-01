import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: /(routing|lab-buttons|lab-unlock-workerd|spa-nav-workerd|placement|mobile-overflow|nav-active|prerender-noscript|round26-homepage|round27-copy-consistency|round28-security-headers|round29-privacy-disclosures|round30-continue-marker|round31-builder-03-setup|round32-builder-setup|round33-room-scope-builds-on|round34-room-jargon-glosses|round35-portfolio-capstone-faq|round36-a11y-audit|round37-verification-scope|round42-beginner-foundations-a11y|round45-room-capstone-copy|round46-room-unlock-copy|round47-ci-gated-copy|round48-start-pointer-copy|round49-homepage-hero-nav)\.spec\.mjs/,
  timeout: 120000,
  fullyParallel: false,
  reporter: [['list']],
  use: {
    headless: true,
    viewport: { width: 1280, height: 800 }
  }
});
