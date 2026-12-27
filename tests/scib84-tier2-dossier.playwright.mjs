import { chromium } from '/workspace/spaceeggz-pw/node_modules/playwright/index.mjs';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, extname } from 'node:path';

const root = new URL('../public', import.meta.url).pathname;
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };

const server = createServer((req, res) => {
  const url = new URL(req.url || '/', 'http://127.0.0.1');
  let file = join(root, decodeURIComponent(url.pathname));
  if (!existsSync(file) || statSync(file).isDirectory()) {
    if (extname(file)) { res.writeHead(404); res.end('missing'); return; }
    file = join(root, 'index.html');
  }
  const body = readFileSync(file);
  res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' });
  res.end(body);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const base = 'http://127.0.0.1:' + port + '/';

const routes = ['#/command-hq', '#/learning-path', '#/ops-tracker', '#/badges', '#/capstone', '#/operator/reference', '#/room/01'];
const viewports = [{ width: 1280, height: 800 }, { width: 1440, height: 900 }];
const failures = [];
const rows = [];

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
mkdirSync('/workspace/scib84-verify', { recursive: true });

for (const vp of viewports) {
  const context = await browser.newContext({ viewport: vp, colorScheme: 'dark' });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', (err) => errors.push(err.message));
  let baselineHeight = null;
  for (const hash of routes) {
    errors.length = 0;
    await page.goto(base + hash, { waitUntil: 'networkidle', timeout: 60000 });
    await page.waitForTimeout(800);
    const m = await page.evaluate(() => {
      const topbar = document.querySelector('.topbar');
      const right = document.querySelector('.topbar-right');
      const dossier = document.querySelector('.nav-btn-dossier');
      const sound = document.querySelector('#toggle-sound');
      const wrap = document.querySelector('.live-benchmark-card .live-benchmark-table-wrap, .live-benchmark-card .table-wrap');
      const topbarBox = topbar.getBoundingClientRect();
      const rightStyle = getComputedStyle(right);
      const topStyle = getComputedStyle(topbar);
      const dossierBox = dossier.getBoundingClientRect();
      const soundBox = sound.getBoundingClientRect();
      const rightKids = [...right.children].filter((el) => getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().height > 0);
      const tops = rightKids.map((el) => Math.round(el.getBoundingClientRect().top));
      const rightWrapped = tops.length > 1 && Math.max(...tops) - Math.min(...tops) > 4;
      return {
        topbarHeight: Math.round(topbarBox.height * 10) / 10,
        topbarWrap: topStyle.flexWrap,
        rightWrap: rightStyle.flexWrap,
        dossierRight: Math.round(dossierBox.right * 10) / 10,
        soundLeft: Math.round(soundBox.left * 10) / 10,
        rightWrapped,
        docScroll: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        table: wrap ? { scrollWidth: wrap.scrollWidth, clientWidth: wrap.clientWidth } : null,
        headers: [...document.querySelectorAll('.live-benchmark-six-col th')].map((th) => th.textContent.trim()),
        costVisible: [...document.querySelectorAll('.live-benchmark-six-col td')].some((td) => td.textContent.includes('$0.0831'))
      };
    });
    if (baselineHeight === null) baselineHeight = m.topbarHeight;
    const problems = [];
    if (m.topbarHeight !== baselineHeight) problems.push('topbar height ' + m.topbarHeight + ' != ' + baselineHeight);
    if (m.topbarWrap !== 'nowrap') problems.push('topbar flex-wrap ' + m.topbarWrap);
    if (m.rightWrap !== 'nowrap') problems.push('topbar-right flex-wrap ' + m.rightWrap);
    if (m.rightWrapped) problems.push('topbar-right children wrapped');
    if (!(m.dossierRight < m.soundLeft)) problems.push('dossierBox.right ' + m.dossierRight + ' !< soundBox.left ' + m.soundLeft);
    if (!(m.docScroll <= m.innerWidth)) problems.push('document overflow ' + m.docScroll + ' > ' + m.innerWidth);
    if (errors.length) problems.push('errors ' + errors.join(' | '));
    if (hash === '#/operator/reference') {
      if (!m.table) problems.push('missing benchmark table wrapper');
      else if (!(m.table.scrollWidth <= m.table.clientWidth)) problems.push('table inner scroll ' + m.table.scrollWidth + ' > ' + m.table.clientWidth);
      if (m.headers.length !== 6) problems.push('header count ' + m.headers.length);
      if (!m.costVisible) problems.push('cost cell missing');
      const tier = await page.evaluate(async () => {
        const badge = [...document.querySelectorAll('.tag, .pill, [class*="tag"]')].map((el) => el.textContent.trim());
        const cmd = document.querySelector('[data-blind-grade-cosign-command]');
        const links = [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')).filter((h) => h && h.startsWith('/'));
        const broken = [];
        for (const href of links) {
          const res = await fetch(href.split('#')[0], { method: 'GET' });
          if (!res.ok) broken.push(href + ' ' + res.status);
        }
        return {
          badgeText: document.body.innerText.includes('Tier 2 · Blind-Grader Attested (Live)') || document.body.innerText.includes('TIER 2 · BLIND-GRADER ATTESTED (LIVE)'),
          bodyHas: document.body.innerText.match(/Tier 2[^\n]{0,80}/gi),
          command: cmd ? cmd.textContent : null,
          broken,
          links: links.length
        };
      });
      if (!tier.badgeText) problems.push('missing Tier 2 badge ' + JSON.stringify(tier.bodyHas));
      if (!tier.command || !tier.command.includes('cosign verify-blob') || !tier.command.includes('--certificate-identity') || !tier.command.includes('blind-grade.yml@refs/heads/main')) problems.push('missing cosign command');
      if (tier.command && tier.command.includes('\\n')) problems.push('command shows literal backslash-n');
      if (tier.broken.length) problems.push('broken links ' + tier.broken.join(','));
      console.log(JSON.stringify({ tier }));
      if (vp.width === 1280) {
        await page.screenshot({ path: '/workspace/scib84-verify/dossier-tier2-live-1280.png', fullPage: true });
      }
    }
    const row = { viewport: vp.width + 'x' + vp.height, hash, ...m, errors: [...errors], problems };
    rows.push(row);
    if (problems.length) failures.push(row);
    console.log(JSON.stringify({ viewport: row.viewport, hash, topbarHeight: m.topbarHeight, topbarWrap: m.topbarWrap, rightWrap: m.rightWrap, dossierRight: m.dossierRight, soundLeft: m.soundLeft, docScroll: m.docScroll, innerWidth: m.innerWidth, table: m.table, problems }));
  }
  await context.close();
}
await browser.close();
server.close();
if (failures.length) {
  console.error('FAIL', failures.length);
  process.exit(1);
}
console.log('PASS', rows.length);
