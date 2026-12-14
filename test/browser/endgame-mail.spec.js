/* Run against the built player (`bash scripts/check.sh`, then serve _site/).
   BASE_URL defaults to http://localhost:8765/. PLAYWRIGHT and CHROME are optional.
   Each run starts from a post-confrontation save. The two reports, final decision
   and ending card are reached through the browser UI with accelerated timers. */
'use strict';

const assert = require('node:assert/strict');
const { chromium, webkit } = require(process.env.PLAYWRIGHT || 'playwright');
const url = process.env.BASE_URL || 'http://localhost:8765/';
const browserType = process.env.ENGINE === 'webkit' ? webkit : chromium;

async function startFromCheckpoint(page, language, withReports = true) {
  await page.goto(url);
  await page.waitForFunction(() => window.NS?.S);
  await page.evaluate(({ lang, withReports }) => {
    const state = NS.freshState();
    state.settings.language = lang;
    state.settings.tutorialSeen = state.started = state.warned = state.introDone = true;
    state.clock.t = '2026-03-13T23:00';
    const flags = ['introDone', 'in:seokjin_work'];
    // e_confront's last step delivers the reports (final_reports_delivered, #168); the fixture marks it fired, so set its flag too.
    if (withReports) flags.push('phase:9', 'deduced', 'confronted', 'ev:e_confront', 'final_reports_delivered');
    for (const flag of flags) {
      state.flags[flag] = Date.now();
    }
    const postReportEvents = ['e_final_ask', 'e_epi1', 'e_epi2', 'e_epiA1'];
    for (const event of NS.list('events')) {
      if (!postReportEvents.includes(event.id)) state.fired[event.id] = true;
    }
    NS.S = state;
    const device = NS.D('seokjin_work');
    Object.assign(device, { auth: true, unlocked: true, lockSeen: true });
    if (!withReports) {
      device.app = 'mail';
      device.nav.mail = [{ v: 'root' }, { v: 'attachment', id: 'd_nj_official', mail: 'ml_sjw_reports' }];
    }
    NS.save(true);
  }, { lang: language, withReports });
  await resume(page);
}

async function resume(page) {
  await page.reload();
  await page.locator('#intro [data-i=continue]').click();
  await page.locator('#intro').waitFor({ state: 'detached' });
}

async function checkLockedAttachment(browser) {
  const page = await browser.newPage();
  try {
    await startFromCheckpoint(page, 'en', false);
    await page.getByText('Document unavailable', { exact: true }).waitFor();
    assert.equal(await page.locator('.docwrap .paper').count(), 0);
    assert.equal(await page.evaluate(() => NS.has('view:d_nj_official')), false);
    console.log(`PASS: restored attachment stays locked before confrontation (${browserType.name()})`);
  } finally {
    await page.close();
  }
}

async function playEnding(browser, language, ending) {
  const page = await browser.newPage({
    viewport: language === 'fr' ? { width: 390, height: 844 } : { width: 1280, height: 900 },
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await startFromCheckpoint(page, language);
    if (ending === 'canon') {
      await page.locator('[data-a=openApp][data-app=evidence]').click();
      await page.locator('[data-v=theories]').click();
      await page.locator('#theory-suspect').fill('An unidentified witness');
      await page.locator('#theory-reason').fill('I still wonder who else was nearby.');
      await page.locator('.view .nav [data-a=back]').click();
      await page.locator('.homezone').click({ position: { x: 50, y: 12 } });
    }
    await page.clock.install();
    await page.locator('[data-a=openApp][data-app=mail]').first().click();
    await page.locator('[data-a=box][data-id=inbox]').click();
    await page.locator('[data-a=mail][data-id=ml_sjw_reports]').click();

    const document = page.locator('.docwrap .paper');
    const checkEvidence = language === 'en' && ending === 'canon';
    const onWorkPhone = () => page.evaluate(() => NS.S.active === 'seokjin_work' && !NS.devAuthorized('namjoon'));
    assert.equal(await page.evaluate(() => NS.has('askwhich')), false);
    for (const id of ['d_nj_official', 'd_nj_conf']) {
      await page.locator(`[data-a=att][data-id=${id}]`).click();
      await document.waitFor({ timeout: 5000 });
      assert.ok(await onWorkPhone(), 'report opens without adding Namjoon’s phone');
      assert.ok(await page.evaluate(docId => NS.has('view:' + docId), id), id + ' is marked read');
      if (id === 'd_nj_official') {
        assert.equal(await page.evaluate(() => NS.has('ev:e_final_ask')), false, 'one report is insufficient');
        await page.waitForFunction(() => JSON.parse(localStorage.getItem('nsfp_save_v2')).flags['view:d_nj_official']);
        const text = await document.innerText();
        await resume(page);
        assert.equal(await document.innerText(), text, 'reload restores the open attachment');
        assert.ok(await onWorkPhone());
        if (checkEvidence) await page.locator('[data-a=saveDoc][data-id=d_nj_official]').click();
      }
      await page.locator('.view .nav [data-a=back]').click();
    }

    const home = () => page.locator('.homezone').click({ position: { x: 50, y: 12 } });
    await home();
    if (checkEvidence) {
      await page.locator('[data-a=openApp][data-app=evidence]').click();
      await page.locator('[data-a=go][data-v=saved]').click();
      await page.locator('[data-a=evOpen][data-k="docs:d_nj_official"]').click();
      await document.waitFor();
      assert.ok(await onWorkPhone(), 'saved report reopens on the work phone');
      await home();
    }
    await page.locator('[data-a=openApp][data-app=messages]').first().click();
    await page.locator('[data-a=conv][data-id=c_sjw_nj]').click();
    await page.clock.runFor(55_000);
    assert.ok(await onWorkPhone());
    assert.equal(await page.evaluate(() => NS.S.ending), null);
    const option = ending === 'canon' ? 0 : 1;
    await page.locator(`[data-a=choose][data-d=dl_final][data-i="${option}"]`).click({ timeout: 6000 });

    // On the arrest route the command to the chief is a separate, player-selected message.
    for (let step = 0; step < 16; step++) {
      await page.clock.runFor(20_000);
      if (await page.locator('.endcard.on').count() && await page.evaluate(()=>NS.devAuthorized('namjoon'))) break;
      const drafts = await page.evaluate(() => Object.entries(NS.S.replyDrafts).map(([id,d])=>({id,thread:d.thread})));
      for (const draft of drafts) {
        await page.evaluate(thread=>NS.ui.go({dev:NS.mainDev(),app:'messages',r:{v:'conv',id:NS.liveConv(thread).id}}),draft.thread);
        const choice = page.locator('[data-a=choose][data-d="'+draft.id+'"]');
        if(await choice.count()) await choice.click();
      }
    }
    const card = page.locator('.endcard.on');
    await card.waitFor({ timeout: 6000 });
    const result = await page.evaluate(() => ({
      ending: NS.S.ending,
      epilogue: NS.has('epilogueDone'),
      namjoon: NS.devAuthorized('namjoon'),
      choice: NS.S.chosen.dl_final,
      title: NS.tr(NS.rec('endings', NS.S.ending).title),
    }));
    assert.deepEqual(result, { ending, epilogue: true, namjoon: true, choice: option, title: await card.locator('h1').innerText() });
    await card.locator('[data-e=stay]').click();
    assert.ok(await page.evaluate(() => NS.has('endSeen')));
    await page.evaluate(() => NS.ui.openEvidence({ v: 'root' }));
    assert.equal(await page.getByRole('progressbar').getAttribute('value'), '100');
    assert.deepEqual(await page.evaluate(() => Object.keys(NS.S.theories)), ending === 'canon' ? ['third'] : []);
    assert.deepEqual(errors, [], 'browser page errors');
    console.log(`PASS: ${language} ${ending} reports, restored attachment and epilogue (${browserType.name()})`);
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await browserType.launch(browserType === chromium && process.env.CHROME
    ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] }
    : {});
  try {
    await checkLockedAttachment(browser);
    for (const language of ['en', 'fr']) {
      for (const ending of ['canon', 'alt']) await playEnding(browser, language, ending);
    }
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
