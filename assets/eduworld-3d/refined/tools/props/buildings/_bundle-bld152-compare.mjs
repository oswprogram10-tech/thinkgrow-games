// Reorder only the supplied viewer's DOM so each original and refinement share
// one row. The viewer, camera, lights and game's loader are otherwise unchanged.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const viewer = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/ev.cjs';
const require = createRequire(viewer), { chromium } = require('playwright');
const launch = chromium.launch.bind(chromium);
chromium.launch = async (...args) => {
  const browser = await launch(...args), newPage = browser.newPage.bind(browser);
  browser.newPage = async (options) => {
    const page = await newPage(options);
    await page.route('**/ev.html', (route) => route.fulfill({
      contentType: 'text/html',
      body: readFileSync(viewer.replace(/ev\.cjs$/, 'ev.html'), 'utf8').replace('return true;};', `return true;};
        const drawOriginal = window.draw;
        window.draw = async list => {
          await drawOriginal(list);
          if (!${Boolean(process.env.VIEWS)}) {
            const grid = document.getElementById('g'), cells = [...grid.children];
            for (let i = 0; i < cells.length; i += 4)
              for (const j of [0, 2, 1, 3]) if (cells[i + j]) grid.append(cells[i + j]);
          }
        };`),
    }));
    return page;
  };
  return browser;
};
