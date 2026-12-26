import { test, expect } from '@playwright/test';

const BASE_URL = process.env.SPACEEGGZ_URL || 'https://spaceeggz.com';
const ROUTES = [
  '#/command-hq',
  '#/start-here',
  '#/learning-path',
  '#/operator/reference',
  '#/capstone',
  '#/ops-tracker',
  '#/room/00',
  '#/room/01',
  '#/room/02',
  '#/room/03',
  '#/room/04',
  '#/room/05',
  '#/room/06',
  '#/room/07',
  '#/room/08',
  '#/room/09'
];
const ROOM_ROUTES = ROUTES.filter((route) => route.startsWith('#/room/'));
const DRILL_BY_ROOM = {
  '05': /Drill 4/i,
  '06': /Drill 5/i,
  '07': /Drill 6/i,
  '08': /Drill 7/i,
  '09': /Drill 8/i
};
const CONCRETE_FLAG = /FLAG\{[A-Za-z0-9_]+\}/;
const CHECKBOX_PREFIX = /^\s*[1-4]\.\s+/;

function roomNumber(route) {
  return route.slice(-2);
}

async function gotoRoute(page, route) {
  await page.goto(`${BASE_URL}/${route}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction((expected) => window.location.hash === expected, route);
  await page.locator('#main-content').waitFor({ state: 'visible' });
}

async function closeStudyBot(page) {
  const drawer = page.locator('#study-bot-drawer');
  if (await drawer.evaluate((el) => el.classList.contains('open')).catch(() => false)) {
    await page.locator('#study-bot-close').click();
    await expect(drawer).toBeHidden();
  }
}

async function closeQuickNav(page) {
  const drawer = page.locator('#attackbox-drawer');
  if (await drawer.evaluate((el) => !el.classList.contains('hidden')).catch(() => false)) {
    await page.locator('#attackbox-close-btn').click();
    await expect(drawer).toHaveClass(/hidden/);
  }
}

test.describe('SpaceEggz live audit', () => {
  test('all 16 routes stay free of uncaught errors and console errors', async ({ page }) => {
    const pageErrors = [];
    const consoleErrors = [];
    page.on('pageerror', (error) => pageErrors.push(String(error)));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    for (const route of ROUTES) {
      await gotoRoute(page, route);
      await expect(page.locator('#main-content')).not.toBeEmpty();
    }

    expect(pageErrors, pageErrors.join('\n')).toEqual([]);
    expect(consoleErrors, consoleErrors.join('\n')).toEqual([]);
  });

  test('Study Bot toggle opens the drawer and references the active room', async ({ page }) => {
    for (const route of ROUTES) {
      await gotoRoute(page, route);
      const toggle = page.locator('#study-bot-toggle');
      await expect(toggle).toBeVisible();
      await toggle.click();
      const drawer = page.locator('#study-bot-drawer');
      await expect(drawer).toBeVisible();
      await expect(drawer).toHaveClass(/open/);
      if (ROOM_ROUTES.includes(route)) {
        const roomCode = `ROOM-${roomNumber(route)}`;
        await expect(page.locator('#study-bot-context')).toContainText(roomCode);
      }
      await closeStudyBot(page);
    }
  });

  test('QuickNav links compute to emerald with no underline', async ({ page }) => {
    await gotoRoute(page, '#/command-hq');
    await page.locator('#toggle-attackbox').click();
    const links = page.locator('.attackbox-routes a[data-quicknav-route]');
    await expect(links.first()).toBeVisible();
    const count = await links.count();
    expect(count).toBeGreaterThan(0);
    for (let index = 0; index < count; index += 1) {
      const styles = await links.nth(index).evaluate((el) => {
        const computed = getComputedStyle(el);
        return { color: computed.color, decoration: computed.textDecorationLine };
      });
      expect(styles.color).toBe('rgb(52, 211, 153)');
      expect(styles.decoration).toBe('none');
    }
    await closeQuickNav(page);
  });

  test('room checkboxes have no 1.-4. prefixes and Room 09 randomizes across reloads', async ({ page }) => {
    for (const route of ROOM_ROUTES) {
      await gotoRoute(page, route);
      const labels = await page.locator('#active-lab-body label, #active-lab-body .toggle-title').allTextContents();
      for (const label of labels) {
        expect(label, `${route} checkbox label`).not.toMatch(CHECKBOX_PREFIX);
      }
    }

    const orders = new Set();
    for (let attempt = 0; attempt < 8; attempt += 1) {
      await gotoRoute(page, '#/room/09');
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.location.hash === '#/room/09');
      const titles = await page.locator('#active-lab-body .toggle-title').allTextContents();
      expect(titles.length).toBeGreaterThan(1);
      for (const title of titles) {
        expect(title).not.toMatch(CHECKBOX_PREFIX);
      }
      orders.add(titles.join('|'));
      if (orders.size > 1) break;
    }
    expect(orders.size, 'Room 09 checkbox order should change across reloads').toBeGreaterThan(1);
  });

  test('Rooms 05-09 keep Drill 4-8 numbering with no gap', async ({ page }) => {
    for (const [num, pattern] of Object.entries(DRILL_BY_ROOM)) {
      await gotoRoute(page, `#/room/${num}`);
      const body = await page.locator('#main-content').innerText();
      expect(body).toMatch(pattern);
      if (num !== '05') {
        expect(body).not.toMatch(/Drill 4\s*(->|→)\s*Drill 6/i);
      }
    }

    await gotoRoute(page, '#/learning-path');
    const catalog = await page.locator('#main-content').innerText();
    expect(catalog).toMatch(/Drill 5/);
    expect(catalog).toMatch(/Drill 6/);
    expect(catalog).toMatch(/Drill 7/);
    expect(catalog).toMatch(/Drill 8/);
  });

  test('Rooms 02-09 Task 2 is an Architecture Readiness Gate with no FLAG rewards', async ({ page }) => {
    for (const num of ['02', '03', '04', '05', '06', '07', '08', '09']) {
      await gotoRoute(page, `#/room/${num}`);
      const main = page.locator('#main-content');
      await expect(main).toContainText('Architecture Readiness Gate');
      const text = await main.innerText();
      expect(text).not.toMatch(CONCRETE_FLAG);
    }
  });

  test('Command HQ splits verifier overhead from end-to-end latency', async ({ page }) => {
    await gotoRoute(page, '#/command-hq');
    const main = page.locator('#main-content');
    await expect(main).toContainText('Verifier Overhead (P95)');
    await expect(main).toContainText('End-to-End Task Latency (P95)');
    await expect(main).toContainText('51904074759');
    await expect(main).toContainText('60/60');
    await expect(main).not.toContainText('51867578737');
  });
});
