import puppeteer from 'puppeteer-core';

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu']
});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (err) => errors.push(String(err)));

await page.setViewport({ width: 1280, height: 800 });
await page.goto('http://127.0.0.1:8788/', { waitUntil: 'networkidle0' });
const desktop = await page.$eval('nav a[href="/agentbox/"]', (el) => el.textContent.trim());
if (desktop !== 'AGENTBOX') throw new Error('Desktop AgentBox nav missing');

await page.click('#labFilters [data-filter="esp32"]');
const cards = await page.$$eval('.lab-card', (els) => els.length);
if (cards < 1) throw new Error('Lab filters broke');

await page.click('[data-tab="astro"]');
const astroHidden = await page.$eval('#tab-astro', (el) => el.classList.contains('hidden'));
if (astroHidden) throw new Error('RF tab switcher broke');

await page.setViewport({ width: 390, height: 844 });
await page.click('#mobileMenuBtn');
const mobileHidden = await page.$eval('#mobileMenu', (el) => el.classList.contains('hidden'));
if (mobileHidden) throw new Error('Mobile menu did not open');
const mobileLink = await page.$eval('#mobileMenu a[href="/agentbox/"]', (el) => el.textContent.trim());
if (!mobileLink.includes('AGENTBOX')) throw new Error('Mobile AgentBox link missing');

if (errors.length) throw new Error(errors.join('\n'));
console.log('Homepage navigation and existing interactions passed');
await browser.close();
