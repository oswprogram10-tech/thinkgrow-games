import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const refine = `${scratch}/refine`;
const require = createRequire(`${refine}/ev.cjs`);
const { chromium } = require('playwright');
const launch = chromium.launch.bind(chromium);
const originalsOnly = process.argv.includes('--original');
const street = process.argv.includes('--street');

// The supplied viewer has a 50 m far plane, which cuts these tall towers
// diagonally in half at the requested 48.4 m camera distance. Change only
// its served HTML, in memory; the shared renderer and game loader stay intact.
chromium.launch = async options => {
  const browser = await launch(options), newPage = browser.newPage.bind(browser);
  browser.newPage = async options => {
    const page = await newPage(options);
    await page.route('**/ev.html', route => route.fulfill({
      contentType: 'text/html',
      body: readFileSync(`${refine}/ev.html`, 'utf8')
        .replace('4/3,.05,50', '4/3,.05,160')
        .replace('PerspectiveCamera(32', `PerspectiveCamera(${street ? 32 : 44}`),
    }));
    const screenshot = page.screenshot.bind(page);
    page.screenshot = async options => {
      if (!originalsOnly) await page.evaluate(() => {
        const grid = document.getElementById('g'), cells = [...grid.children];
        for (let i = 0; i < cells.length; i += 4)
          for (const j of [0, 2, 1, 3]) if (cells[i + j]) grid.append(cells[i + j]);
      });
      return screenshot(options);
    };
    return page;
  };
  return browser;
};

const labels = ['고층 주상복합 · 상업 포디움', '고층 주상복합 · 주거 타워', '고층 주상복합 · 입체 공용층'];
const items = [];
for (let i = 0; i < labels.length; i++) {
  const short = `bld-res-urban-mixed-highrise-00${i + 1}-v1`;
  const camera = street ? '@17.5@2.1' : '@48.4@11.4';
  items.push(`${labels[i]} 원본${camera}=${refine}/orig-bld/${short}.glb`);
  if (!originalsOnly) items.push(`${labels[i]} 개선${camera}=/home/user/thinkgrow-games/assets/eduworld-3d/refined/ew3d-${short}.glb`);
}
if (street) process.env.VIEWS = JSON.stringify([['낮', .35], ['낮', Math.PI + .65]]);
process.argv = [process.argv[0], `${refine}/ev.cjs`, `${scratch}/oc/runs/bld441/cmp.png`, ...items];
require(`${refine}/ev.cjs`);
