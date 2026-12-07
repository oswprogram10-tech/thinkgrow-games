// Preload for the supplied comparison viewer: its 50 m far plane clips this
// bundle at the requested 56.9 m camera distance. A 42 degree field of view
// also leaves room for the complete 33.45 m crown. Only served HTML changes.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const viewer = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/ev.cjs';
const require = createRequire(viewer);
const { chromium } = require('playwright');
const launch = chromium.launch.bind(chromium);
chromium.launch = async (...args) => {
  const browser = await launch(...args);
  const newPage = browser.newPage.bind(browser);
  browser.newPage = async (options) => {
    const page = await newPage({ ...options, viewport: {
      width: 1920, height: Math.ceil(options.viewport.height / 2 * (process.env.BLD064_DETAILS ? 1.5 : 1)),
    } });
    await page.route('**/ev.html', (route) => route.fulfill({
      contentType: 'text/html',
      body: readFileSync(viewer.replace(/ev\.cjs$/, 'ev.html'), 'utf8')
        .replace('PerspectiveCamera(32,', 'PerspectiveCamera(42,')
        .replace(',.05,50)', ',.05,250)')
        .replace('return true;};', `return true;};
          const drawBundle = window.draw;
          window.draw = async list => {
            await drawBundle(list);
            if (!${Boolean(process.env.VIEWS)}) {
              const grid = document.getElementById('g'), cells = [...grid.children];
              for (let i = 0; i < cells.length; i += 4) {
                for (const j of [0, 2, 1, 3]) if (cells[i + j]) grid.append(cells[i + j]);
              }
            }
            if (${Boolean(process.env.BLD064_DETAILS)}) {
              await drawBundle(list.map(p => ({ ...p, label: p.label + ' · 거리', dist: 13, ly: 1.65, views: [['낮', .18]] })));
            }
          };`),
    }));
    return page;
  };
  return browser;
};
