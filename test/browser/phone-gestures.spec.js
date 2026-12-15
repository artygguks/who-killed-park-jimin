/* Build the player with bash scripts/check.sh and serve _site/ before running.
   Set BROWSER=webkit for WebKit. BASE_URL, PLAYWRIGHT and CHROME are optional.
   Chromium uses native touch events for swipes. WebKit uses native taps and
   mouse drags because Playwright's public WebKit touchscreen API offers taps. */
'use strict';

const assert = require('node:assert/strict');
const { chromium, webkit } = require(process.env.PLAYWRIGHT || 'playwright');
const browserType = process.env.BROWSER === 'webkit' ? webkit : chromium;
const url = process.env.BASE_URL || 'http://127.0.0.1:8765/';

async function center(page, selector) {
  await page.waitForFunction(sel => {
    const element = document.querySelector(sel);
    if (!element) return false;
    const box = element.getBoundingClientRect();
    return element.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
  }, selector, { timeout: 8000 });
  const box = await page.locator(selector).boundingBox();
  assert.ok(box, `${selector} must have a hit target`);
  return { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) };
}

async function drag(page, cdp, selector, dy, hold = 0) {
  const start = await center(page, selector);
  if (cdp) {
    const send = (type, y) => cdp.send('Input.dispatchTouchEvent', {
      type, touchPoints: type === 'touchEnd' ? [] : [{ x: start.x, y, id: 1 }],
    });
    await send('touchStart', start.y);
    for (let step = 1; step <= 8; step++) await send('touchMove', start.y + dy * step / 8);
    if (hold) await page.waitForTimeout(hold);
    await send('touchEnd', start.y + dy);
  } else {
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x, start.y + dy, { steps: 8 });
    if (hold) await page.waitForTimeout(hold);
    await page.mouse.up();
  }
  // Give native input dispatch and the phone's CSS transition time to finish.
  // CDP input and compositor transitions use the real browser clock.
  await new Promise(resolve => setTimeout(resolve, 550));
}

async function run(browser) {
  const context = await browser.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const cdp = browserType === chromium ? await context.newCDPSession(page) : null;
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const locate = selector => page.locator(selector).first();
  const tap = async selector => {
    const point = await center(page, selector);
    await page.touchscreen.tap(point.x, point.y);
    await page.waitForTimeout(450);
  };
  // The page runs on Playwright's fake clock: a wait must let that clock move, or a timer-driven step (an unlock
  // animation, a device switch) can sit frozen while real time runs out. Advance it in small steps while polling.
  const wait = async (fn, arg) => {
    for (let i = 0; i < 80; i++) {
      if (await page.evaluate(fn, arg)) return;
      await page.clock.runFor(100);
      await page.waitForTimeout(25);
    }
    throw new Error('Timed out waiting for ' + String(fn).slice(0, 120));
  };
  const shown = selector => locate(selector).waitFor({ state: 'visible', timeout: 8000 });
  const app = name => `.app-ic[data-app="${name}"]`;
  const closeControlCentre = async () => {
    await new Promise(resolve => setTimeout(resolve, 350));
    await locate('.ccenter .bgblur').tap({ position: { x: 12, y: 650 } });
    await wait(() => !document.querySelector('.ccenter.on'));
    await page.waitForTimeout(450);
  };
  try {
    await page.clock.install();
    await page.goto(url);
    await locate('[data-lang=en]').tap();
    await locate('[data-i=start]').tap();
    await locate('[data-guide=menu]').tap();
    await page.getByText('Save to Evidence', { exact: true }).tap();
    await locate('[data-guide=next]').tap();
    await locate('[data-guide=done]').tap();
    await page.clock.runFor(14000);
    await locate('.brief .go.on').tap();
    await page.clock.runFor(1300);

    await drag(page, cdp, '.homezone .homebar', -180);
    await wait(() => NS.D().unlocked);
    const safari = locate(app('safari'));
    await wait(() => {
      const icon = document.querySelector('.app-ic[data-app="safari"]');
      const box = icon.getBoundingClientRect();
      return icon.contains(document.elementFromPoint(box.x + box.width/2, box.y + box.height/2));
    });
    await safari.tap();await wait(() => NS.D().app === 'safari');

    await tap('.tzR');
    await shown('.ccenter.on');
    const originalMute = await page.evaluate(() => NS.S.settings.mute);
    await locate('.ccenter [data-a=ccMute]').tap();
    assert.notEqual(await page.evaluate(() => NS.S.settings.mute), originalMute);
    await closeControlCentre();

    await drag(page, cdp, '.tzR', 155);
    await shown('.ccenter.on');
    await closeControlCentre();
    await tap('.tzL');
    await shown('.ncenter.on');
    await locate('.ncenter .nc-dismiss').tap();
    await wait(() => !document.querySelector('.ncenter.on'));
    await page.waitForTimeout(450);
    await drag(page, cdp, '.tzL', 155);
    await shown('.ncenter.on');
    await drag(page, cdp, '.ncenter .nc-dismiss', -135);
    await wait(() => !document.querySelector('.ncenter.on'));

    await page.clock.runFor(45000);
    await wait(() => NS.has('dev:jimin'));
    await drag(page, cdp, '.homezone .homebar', -150, 580);
    await shown('.switcher.on');
    await locate('.switcher [data-d=jimin]').tap();
    await page.clock.runFor(800);
    await wait(() => NS.S.active === 'jimin');
    await wait(() => getComputedStyle(document.querySelector('.lock')).transform === 'none');
    const notifications = locate('.lock .lnotifs');
    const scrollTop = await notifications.evaluate(list => list.scrollHeight > list.clientHeight ? list.scrollTop : 0);
    assert.ok(scrollTop > 0, 'earlier lock screen notifications have a scrollable extent');
    if (cdp) {
      await drag(page, cdp, '.lock .lnotifs', 95);
      await wait(top => document.querySelector('.lock .lnotifs').scrollTop < top, scrollTop);
      assert.equal(await locate('.pass.on').count(), 0, 'scrolling notifications keeps the lock screen open');
    }
    await drag(page, cdp, '.homezone .homebar', -160);
    await shown('.pass.on');
    for (const digit of '120214') await locate(`.pass [data-k="${digit}"]`).tap();
    await wait(() => NS.D().unlocked);
    await locate(app('messages')).tap();
    await drag(page, cdp, '.homezone .homebar', -150, 580);
    await locate('.switcher [data-d=seokjin_work]').tap();
    await page.clock.runFor(800);
    await wait(() => NS.S.active === 'seokjin_work' && NS.D().app === 'safari');
    await drag(page, cdp, '.homezone .homebar', -150, 580);
    await locate('.switcher [data-d=jimin]').tap();
    await page.clock.runFor(800);
    await wait(() => NS.S.active === 'jimin' && NS.D().app === 'messages' && NS.D().unlocked);
    assert.deepEqual(errors, []);
    console.log(`PASS ${browserType.name()} – opening, overlay controls, unlock and returning to each phone`);
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await browserType.launch(browserType === chromium && process.env.CHROME
    ? { executablePath: process.env.CHROME } : {});
  try { await run(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
