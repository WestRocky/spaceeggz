import puppeteer from 'puppeteer-core';

const BASE = 'http://127.0.0.1:8788';

for (const path of ['/agentbox', '/agentbox/', '/agentbox/foo']) {
  const res = await fetch(`${BASE}${path}`, { redirect: 'manual' });
  if (res.status !== 301) throw new Error(`${path} returned ${res.status}, expected 301`);
  const location = res.headers.get('location') || '';
  if (!location.endsWith('/')) throw new Error(`${path} redirected to ${location}`);
}

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu']
});
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (err) => errors.push(String(err)));

await page.setViewport({ width: 1280, height: 800 });
await page.goto(`${BASE}/`, { waitUntil: 'networkidle0' });
await page.waitForSelector('#account-signin-btn');
const heading = await page.$eval('#main-content', (el) => el.innerText);
if (!heading.includes('Fail-Closed AI Agent Engineering')) throw new Error('Root page did not render AgentBox');

await page.click('[data-view="rooms"]');
await page.waitForFunction(() => document.getElementById('main-content')?.innerText.includes('Learning Path'));

const favicon = await page.$eval('link[rel="icon"][href="/favicon.ico"]', (el) => el.getAttribute('href'));
if (favicon !== '/favicon.ico') throw new Error('Root favicon missing');

if (errors.length) throw new Error(errors.join('\n'));
console.log('Root AgentBox page and /agentbox redirects passed');
await browser.close();
