/* Run against the public build. BASE_URL, PLAYWRIGHT and CHROME are optional.
   BROWSER=webkit uses Playwright WebKit. Each test uses a recovered Jimin phone checkpoint. */
'use strict';

const assert = require('node:assert/strict');
const { chromium, webkit } = require(process.env.PLAYWRIGHT || 'playwright');
const browserType = process.env.BROWSER === 'webkit' ? webkit : chromium;
const url = process.env.BASE_URL || 'http://127.0.0.1:13064/';
const layouts = [
  { width: 320, height: 548, mobile: true, language: 'en' },
  { width: 320, height: 548, mobile: true, language: 'fr' },
  { width: 390, height: 844, mobile: true, language: 'en' },
  { width: 1366, height: 900, mobile: false, language: 'en' },
];

async function checkStatus(browser, { width, height, mobile, language }) {
  const label = `${browserType.name()} ${width}×${height} ${language}`;
  const page = await browser.newPage({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce', ignoreHTTPSErrors: true });
  try {
    await page.goto(url);
    await page.waitForFunction(() => window.NS?.S && document.querySelector('.homezone'));
    await page.evaluate(language => {
      const save = NS.freshState();
      save.warned = save.introDone = true;
      save.settings.language = language;
      save.settings.motion = false;
      save.settings.tutorialSeen = true;
      save.active = 'jimin';
      save.flags['dev:jimin'] = save.flags['in:jimin'] = true;
      for (const event of NS.list('events')) save.fired[event.id] = true;
      NS.S = save;
      Object.assign(NS.D(), { auth: true, unlocked: true, lockSeen: true });
      NS.setLanguage(language);
      document.querySelectorAll('.language-panel,.intro,.brief').forEach(element => element.remove());
      NS.ui.renderAll();
      NS.ui.openApp('glimpse', { v: 'root', reset: true });
    }, language);

    const verify = async state => {
      await page.waitForFunction(() => {
        const status = document.querySelector('.sbar').getBoundingClientRect();
        return status.top >= 0 && status.bottom <= innerHeight;
      });
      const clear = await page.evaluate(() => {
        const island = document.querySelector('.island').getBoundingClientRect();
        const leftButton = document.querySelector('.sbar .sbback');
        const left = leftButton.getBoundingClientRect();
        const right = document.querySelector('.sbar .r').getBoundingClientRect();
        const y = left.top + left.height / 2;
        return {
          left: island.left - left.right,
          right: right.left - island.right,
          hits: [left.left + 2, left.right - 2].map(x => {
            const element = document.elementFromPoint(x, y);
            return element?.closest('button') === leftButton ? null : element?.className || element?.tagName || 'off-screen';
          }),
          trailingPoint: [left.right - 2, y],
        };
      });
      assert.ok(clear.left >= 2 && clear.right >= 2, `${label} ${state}: status content overlaps the island (${clear.left.toFixed(1)}px / ${clear.right.toFixed(1)}px)`);
      assert.deepEqual(clear.hits, [null, null], `${label} ${state}: one edge of the status return button is blocked (${JSON.stringify(clear)})`);
      return clear.trailingPoint;
    };
    const clickPoint = point => mobile ? page.touchscreen.tap(...point) : page.mouse.click(...point);

    await verify('recovered device return');
    await page.evaluate(() => NS.ui.island({ kind: 'audio' }));
    await verify('while a recording is playing');
    await page.evaluate(() => {
      NS.ui.island(null);
      NS.ui.go({ app: 'safari', crumb: true });
    });
    await page.locator('.sbar [data-a=crumbBack]').waitFor();
    await clickPoint(await verify('Safari breadcrumb'));
    await page.waitForFunction(() => NS.D().app === 'glimpse');
    await clickPoint(await verify('Evidence return hit target'));
    await page.waitForFunction(() => NS.S.active === 'seokjin_work');
    console.log(`PASS ${label} – idle and active status clearance, breadcrumb and Evidence return hit targets`);
  } finally {
    await page.close();
  }
}

(async () => {
  const options = browserType === chromium && process.env.CHROME ? { executablePath: process.env.CHROME } : {};
  const browser = await browserType.launch(options);
  try {
    for (const layout of layouts) await checkStatus(browser, layout);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
