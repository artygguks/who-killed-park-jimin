/* Release-build cross-app regression. Seed a legacy v2 save and use the phone switcher.
   BASE_URL, PLAYWRIGHT and CHROME are optional; BROWSER=webkit selects WebKit. */
'use strict';

const assert = require('node:assert/strict');
const { chromium, webkit } = require(process.env.PLAYWRIGHT || 'playwright');
const engine = process.env.BROWSER === 'webkit' ? webkit : chromium;
const url = process.env.BASE_URL || 'http://127.0.0.1:13049/';

(async () => {
  const options = engine === chromium && process.env.CHROME ? { executablePath: process.env.CHROME } : {};
  const browser = await engine.launch(options);
  try {
    const page = await browser.newPage({ viewport: { width: 320, height: 548 }, isMobile: true, hasTouch: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url);
    await page.waitForFunction(() => window.NS?.S);
    const keys = await page.evaluate(() => {
      const post = NS.rec('rposts', 'rp_first_reports');
      const comment = post.comments.find(row => !row.removed && !row.parent);
      const forum = 'rposts:' + post.id + ':' + comment.id;
      const music = 'playlists:pl_j_practice:pl_j_practice_t2';
      const nav = {
        seokjin_work: {
          auth: true, unlocked: true, app: 'reddit',
          nav: { reddit: [{ v: 'root', sort: 'new', q: '' }, { v: 'post', id: post.id, comment: comment.id }] }
        },
        jimin: {
          auth: true, unlocked: true, app: 'spotify',
          nav: { spotify: [{ v: 'root', tab: 'library' }, { v: 'track', id: 'pl_j_practice', track: 'pl_j_practice_t2' }] }
        }
      };
      localStorage.setItem('nsfp_save_v2', JSON.stringify({
        v: 2, started: true, warned: true, introDone: true, redditNotice: true, active: 'jimin',
        flags: { introDone: true, 'dev:jimin': true, 'in:jimin': true, 'in:seokjin_work': true },
        fired: Object.fromEntries(NS.list('events').map(event => [event.id, true])),
        settings: { language: 'fr', tutorialSeen: true }, dev: nav,
        saved: { [music]: { dev: 'jimin', note: '' }, [forum]: { dev: 'seokjin_work', note: '' } },
        savedOrder: [music, forum]
      }));
      if (!NS.load()) throw new Error('Legacy test fixture must be accepted by the save loader');
      return { post: post.id, comment: comment.id, music, forum };
    });
    const resume = async () => {
      await page.reload();
      await page.locator('#intro [data-i=continue]').tap();
      await page.locator('#intro').waitFor({ state: 'detached' });
    };
    const switchPhone = async (id, app) => {
      await page.evaluate(() => NS.ui.openSwitcher());
      await page.locator('.switcher.on [data-a=swDev][data-d=' + id + ']').tap();
      await page.waitForFunction(({ id, app }) => NS.S.active === id && NS.D().app === app, { id, app });
    };
    await resume();
    await page.locator('.sp-view').waitFor();
    assert.equal(await page.evaluate(() => NS.ui.route().track), 'pl_j_practice_t2');
    assert.equal(await page.evaluate(() => NS.language()), 'fr');
    await switchPhone('seokjin_work', 'reddit');
    await page.locator('.rd-view').waitFor();
    assert.deepEqual(await page.evaluate(() => [NS.ui.route().id, NS.ui.route().comment]), [keys.post, keys.comment]);
    assert.equal(await page.getByText('Informations non vérifiées', { exact: true }).count(), 0);
    assert.equal(await page.locator('.rd-scroll').evaluate(view => view.scrollWidth <= view.clientWidth), true);
    await page.evaluate(() => NS.save(true));
    await resume();
    assert.equal(await page.evaluate(() => NS.ui.route().comment), keys.comment);
    await switchPhone('jimin', 'spotify');
    await page.locator('.sp-view').waitFor();
    assert.equal(await page.evaluate(() => NS.ui.route().track), 'pl_j_practice_t2');
    assert.deepEqual(await page.evaluate(({ music, forum }) => [
      NS.isSaved(music), NS.isSaved(forum), NS.itemInfo(music)?.optional, NS.itemInfo(forum)?.optional,
      NS.has('saved:' + music), NS.has('saved:' + forum)
    ], keys), [true, true, true, true, false, false]);
    // Long notifications must remain readable inside compact phones in both languages.
    for (const [lang, message] of [
      ['en', 'You can’t message this person right now. Keep investigating.'],
      ['fr', 'Tu ne peux pas contacter cette personne pour le moment. Poursuis ton enquête.']
    ]) {
      await page.evaluate(({lang,message}) => { NS.setLanguage(lang); NS.ui.toast(message); }, {lang,message});
      const toast = page.locator('#os .toast.on');
      await toast.waitFor();
      await page.waitForTimeout(350);
      assert.equal(await toast.innerText(), message);
      assert.ok(await toast.evaluate(el => {
        const a=el.getBoundingClientRect(), b=document.querySelector('#os').getBoundingClientRect();
        return a.left >= b.left + 15 && a.right <= b.right - 15 && el.scrollWidth <= el.clientWidth && getComputedStyle(el).whiteSpace !== 'nowrap';
      }), 'long notification must wrap inside the phone');
    }
    assert.deepEqual(errors, []);
    console.log('PASS ' + engine.name() + ' legacy Spotify and Reddit routes, switcher, compact scroll, refresh and evidence keys');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
