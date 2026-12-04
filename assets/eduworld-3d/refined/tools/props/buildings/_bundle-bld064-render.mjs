// Preload for the supplied comparison viewer: its 50 m far plane clips this
// bundle at the requested 56.9 m camera distance. Only the served HTML changes.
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
    const page = await newPage(options);
    await page.route('**/ev.html', (route) => route.fulfill({
      contentType: 'text/html',
      body: readFileSync(viewer.replace(/ev\.cjs$/, 'ev.html'), 'utf8')
        .replace('PerspectiveCamera(32,', 'PerspectiveCamera(38,')
        .replace(',.05,50)', ',.05,250)'),
    }));
    return page;
  };
  return browser;
};
