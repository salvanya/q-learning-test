// Usage: node scripts/shoot.mjs <url> <outDir> [scenario...]
// Takes screenshots at 1366x650 (1366x768 screen minus browser chrome) and 1920x960,
// and reports whether the page or the Q table overflows.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const [url = 'http://localhost:5179', outDir = 'shots', ...only] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });

const VIEWPORTS = [
  { name: 'small', width: 1366, height: 650 },
  { name: 'large', width: 1920, height: 960 },
];

const scenarios = {
  async training(page) {},
  async epsilon(page) {
    await page.getByRole('button', { name: 'Elegir acción' }).click();
    await page.waitForTimeout(500);
  },
  async dice(page) {
    await page.getByRole('button', { name: 'Elegir acción' }).click();
    await page.getByLabel('ε').fill('0,5');
    await page.getByRole('button', { name: 'Confirmar' }).click();
    await page.waitForTimeout(1700);
  },
  async acting(page) {
    await toEquation(page, 1100);
  },
  async equation(page) {
    await toEquation(page);
  },
  async exploit(page) {
    await page.getByRole('tab', { name: 'Explotación' }).click();
    await page.waitForTimeout(600);
  },
};

// Plays one step up to the equation: ε, dice, best action (valid for explore and exploit), act.
async function toEquation(page, wait = 2600) {
  await page.getByRole('button', { name: 'Elegir acción' }).click();
  await page.getByLabel('ε').fill('0,5');
  await page.getByRole('button', { name: 'Confirmar' }).click();
  await page.waitForTimeout(3600);
  const best = await page.evaluate(() => {
    const row = document.querySelector('.qt-row[data-role="state"]');
    const vals = [...row.querySelectorAll('.qt-cell')].map((c) => Number(c.textContent.replace(',', '.')));
    return vals.indexOf(Math.max(...vals));
  });
  await page.locator('.qt-row[data-role="state"] .qt-cell').nth(best).click();
  await page.getByRole('button', { name: /Realizar experiencia/ }).click();
  await page.waitForTimeout(wait);
}

async function overflow(page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const table = document.querySelector('.qtable');
    const right = document.querySelector('.pane-right');
    return {
      page: doc.scrollHeight > window.innerHeight + 1 || doc.scrollWidth > window.innerWidth + 1,
      table: table ? table.scrollHeight > table.clientHeight + 1 : null,
      right: right ? right.scrollHeight > right.clientHeight + 1 : null,
    };
  });
}

const browser = await chromium.launch();
for (const vp of VIEWPORTS) {
  for (const [name, run] of Object.entries(scenarios)) {
    if (only.length && !only.includes(name)) continue;
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
    await page.goto(url);
    await page.waitForTimeout(400);
    await run(page);
    const file = `${outDir}/${name}-${vp.name}.png`;
    await page.screenshot({ path: file });
    console.log(file, JSON.stringify(await overflow(page)));
    await page.close();
  }
}
await browser.close();
