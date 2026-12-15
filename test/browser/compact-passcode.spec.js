/* After bash scripts/check.sh, serve the public build with:
     python3 -m http.server 8765 --directory _site
   Run with Playwright installed:
     BROWSER=chromium node test/browser/compact-passcode.spec.js
     BROWSER=webkit node test/browser/compact-passcode.spec.js
   BASE_URL overrides the server, PLAYWRIGHT overrides the module path,
   and CHROME can point to an existing Chromium executable. */
'use strict';

const assert = require('node:assert/strict');
const { chromium, webkit } = require(process.env.PLAYWRIGHT || 'playwright');
const baseURL = process.env.BASE_URL || 'http://127.0.0.1:8765/';
const engine = process.env.BROWSER || 'chromium';

const layouts = [
  { width: 375, height: 500, mobile: true, language: 'fr' },
  { width: 375, height: 520, mobile: true, language: 'en' },
  { width: 375, height: 548, mobile: true, language: 'en' },
  { width: 375, height: 667, mobile: true, language: 'en' },
  { width: 1280, height: 900, mobile: false, language: 'en' }
];

async function checkKeypad(browser, { width, height, mobile, language }) {
  const label = `${engine} ${width}×${height} ${language}`;
  const startingHeight = mobile ? 667 : height;
  const page = await browser.newPage({
    viewport: { width, height: startingHeight },
    isMobile: mobile,
    hasTouch: mobile
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(baseURL);
    await page.waitForFunction(() => window.NS?.S && document.querySelector('.homezone'));
    // Load the Jimin lock screen checkpoint. The keypad below uses real browser input.
    await page.evaluate(lang => {
      NS.S.introDone = true;
      NS.S.active = 'jimin';
      NS.S.flags['dev:jimin'] = true;
      NS.D().auth = true;
      NS.D().tries = 2;
      document.querySelectorAll('.language-panel, .intro').forEach(element => element.remove());
      NS.setLanguage(lang);
      NS.ui.renderAll();
      NS.ui.unlockAttempt();
    }, language);
    if (height !== startingHeight) {
      await page.setViewportSize({ width, height });
      // The phone is refitted on the next animation frame after a resize (os.js fitViewport); measure after it.
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    }

    const keypad = page.locator('.pass.on');
    const checkLayout = async stage => {
      const buttons = await keypad.evaluate(panel => {
        const screen = panel.closest('#screen').getBoundingClientRect();
        const gestureTop = document.querySelector('.homezone').getBoundingClientRect().top;
        return [...panel.querySelectorAll('.pad button, .pbot button')].map(button => {
          const box = button.getBoundingClientRect();
          const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
          return {
            key: button.dataset.k || button.dataset.a,
            digit: button.closest('.pad') !== null,
            width: box.width,
            height: box.height,
            clear: box.left >= screen.left && box.right <= screen.right
              && box.top >= screen.top && box.bottom <= gestureTop,
            hittable: hit?.closest('button') === button
          };
        });
      });
      assert.equal(buttons.length, 12, `${label} ${stage} – ten digits plus Cancel and Delete`);
      for (const { key, digit, width, height, clear, hittable } of buttons) {
        const description = `${label} ${stage}, ${key}`;
        assert.ok(clear, `${description} is clipped or overlaps the bottom gesture area`);
        assert.ok(hittable, `${description} center does not hit its button`);
        if (digit) assert.ok(width >= 44 && height >= 44, `${description} is smaller than 44px`);
      }
    };

    const enterCode = async code => {
      for (const digit of code) {
        const key = keypad.locator(`.pad [data-k="${digit}"]`);
        if (mobile) await key.tap();
        else await key.click();
      }
    };

    await checkLayout('before the hint');
    await enterCode('000000');
    await keypad.locator('.phint').waitFor({ state: 'visible' });
    assert.equal(await page.evaluate(() => NS.D('jimin').tries), 3, `${label} counts the wrong passcode`);
    await checkLayout('with the hint');
    await enterCode('120214');
    await page.waitForFunction(() => NS.D('jimin').unlocked);
    assert.deepEqual(errors, [], `${label} page errors`);
    console.log(`PASS ${label} – all keys fit, the wrong passcode shows a hint, and the correct code unlocks`);
  } finally {
    await page.close();
  }
}

async function run() {
  assert.ok(engine === 'chromium' || engine === 'webkit', 'BROWSER must be chromium or webkit');
  const browserType = engine === 'webkit' ? webkit : chromium;
  const options = engine === 'chromium' && process.env.CHROME ? { executablePath: process.env.CHROME } : {};
  const browser = await browserType.launch(options);
  try {
    for (const layout of layouts) await checkKeypad(browser, layout);
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
