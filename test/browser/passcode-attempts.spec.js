/* Serve _site/ after bash scripts/check.sh. BASE_URL, PLAYWRIGHT and CHROME
   are optional. Set BROWSER=webkit to run the same checks in WebKit. */
'use strict';

const assert = require('node:assert/strict');
const { chromium, webkit } = require(process.env.PLAYWRIGHT || 'playwright');
const browserType = process.env.BROWSER === 'webkit' ? webkit : chromium;
const url = process.env.BASE_URL || 'http://127.0.0.1:8765/';

async function checkPasscode(browser) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.clock.install();
    await page.goto(url);
    await page.waitForFunction(() => window.NS?.S);
    // Set up a locked Jimin checkpoint. All passcode actions use real buttons.
    await page.evaluate(() => {
      NS.S.introDone = true;
      NS.S.active = 'jimin';
      NS.S.flags['dev:jimin'] = 1;
      NS.D().auth = true;
      document.querySelectorAll('.language-panel, .intro').forEach(element => element.remove());
      NS.ui.renderAll();
      NS.ui.unlockAttempt();
    });
    const keypad = page.locator('.pass');
    const keys = await keypad.locator('button').evaluateAll(buttons => Object.fromEntries(buttons.map(button => {
      const box = button.getBoundingClientRect();
      return [button.dataset.k || 'cancel', [box.x + box.width / 2, box.y + box.height / 2]];
    })));
    const press = async sequence => {
      for (const key of sequence) await page.mouse.click(...keys[key]);
    };
    const state = () => page.evaluate(() => ({
      tries: NS.D('jimin').tries,
      unlocked: NS.D('jimin').unlocked,
      hint: NS.has('passfail:jimin'),
      solved: NS.has('solved:pass:jimin'),
    }));
    // Keep every extra click inside the device's short verification window.
    await page.clock.pauseAt(new Date(Date.now() + 1000));
    await press('00000012');
    await page.clock.runFor(1000);
    assert.deepEqual(await state(), { tries: 1, unlocked: false, hint: false, solved: false });
    assert.equal(await keypad.locator('.dots .on').count(), 0);

    await press('120214');
    await press(['cancel']);
    await page.clock.runFor(1000);
    assert.deepEqual(await state(), { tries: 1, unlocked: false, hint: false, solved: false });
    assert.equal(await page.locator('.lock.out').count(), 0);

    const strip = await page.locator('.homezone').boundingBox();
    await page.mouse.click(strip.x + 20, strip.y + strip.height / 2);
    assert.equal(await keypad.locator('.dots .on').count(), 0);
    await press('120214');
    const switchTo = async device => {
      await page.locator('#sideCtl [data-s=switcher]').click();
      await page.locator(`.switcher.on [data-a=swDev][data-d=${device}]`).click();
      await page.clock.runFor(1000);
      assert.equal(await page.evaluate(() => NS.S.active), device);
    };
    await switchTo('seokjin_work');
    assert.deepEqual(await state(), { tries: 1, unlocked: false, hint: false, solved: false });
    await switchTo('jimin');
    await page.mouse.click(strip.x + 20, strip.y + strip.height / 2);
    await press('000000');
    await page.clock.runFor(160);
    await switchTo('seokjin_work');
    assert.deepEqual(await state(), { tries: 2, unlocked: false, hint: false, solved: false });
    await switchTo('jimin');
    await page.mouse.click(strip.x + 20, strip.y + strip.height / 2);
    assert.equal(await keypad.locator('.dots .on').count(), 0);
    await press('120214');
    await page.clock.runFor(1000);
    assert.deepEqual(await state(), { tries: 2, unlocked: true, hint: false, solved: true });
    assert.deepEqual(errors, []);
    console.log(`PASS ${browserType.name()} – passcode validation, cancellation, phone switching and clean retry`);
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await browserType.launch(browserType === chromium && process.env.CHROME
    ? { executablePath: process.env.CHROME } : {});
  try { await checkPasscode(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
