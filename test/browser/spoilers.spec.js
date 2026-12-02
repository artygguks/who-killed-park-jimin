/* Browser regression for SP-02 (not part of scripts/check.sh: CI has no Chrome).
   Starts a new game through the normal UI, opens Safari on the work phone, searches "sehyun"
   and asserts the 2025 articles do not open. A final step seeds the discovery flag directly
   (state seeding, not UI) and checks the article then appears.

   Run (from the repository root, after `bash scripts/check.sh` has built _site/):
     (cd _site && python3 -m http.server 8765) &
     PLAYWRIGHT=/opt/node22/lib/node_modules/playwright CHROME=/usr/bin/google-chrome \
       BASE_URL=http://localhost:8765/ node test/browser/spoilers.spec.js
   All three variables are optional and default to the values above. */
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT||'/opt/node22/lib/node_modules/playwright');
const URL_=process.env.BASE_URL||'http://localhost:8765/';
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox']});
  try{
    const p=await browser.newPage({viewport:{width:430,height:900}});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.goto(URL_);await p.waitForTimeout(2500);
    await p.locator('button',{hasText:/^English/}).first().click();await p.waitForTimeout(800);
    await p.getByText('I understand · begin').click();await p.waitForTimeout(1500);
    // Practice step: save the practice message (right-click opens the same menu as a long press).
    await p.getByText('I left your ticket').click({button:'right'});await p.waitForTimeout(500);
    await p.getByText('Save to Evidence').first().click();await p.waitForTimeout(800);
    await p.getByText('Continue',{exact:true}).click();await p.waitForTimeout(600);
    await p.getByText('Start investigation').click();await p.waitForTimeout(9000);
    await p.getByText('Pick up the phone').click();await p.waitForTimeout(2500);
    // Swipe up to unlock.
    await p.mouse.move(215,880);await p.mouse.down();await p.mouse.move(215,600,{steps:8});await p.mouse.move(215,200,{steps:8});await p.mouse.up();await p.waitForTimeout(1500);
    await p.locator('button[data-a=openApp]',{hasText:'Safari'}).click();await p.waitForTimeout(1200);
    const search=async q=>{const i=p.locator('input[aria-label=Address]');await i.click();await i.fill(q);await i.press('Enter');await p.waitForTimeout(1200);return p.innerText('body');};
    const text=await search('sehyun');
    assert.ok(/Search results/i.test(text),'search results page not shown');
    assert.ok(/Kim Sehyun wins the regional mathematics olympiad/.test(text),'fair-play name page should still match');
    for(const bad of ['Student, 17, dies','seoulcourier.example/2025','statement-feb-2025','A statement from Principal Kang Minho'])
      assert.ok(!text.includes(bad),'2025 page leaked at the start: '+bad);
    assert.ok(!/locked|unavailable|not yet/i.test(text.replace(/Lab still can.t get into his phone/,'')),'search must not show a locked message');
    console.log('ok - at the start, searching "sehyun" does not open the 2025 articles');
    // Seed a legitimate discovery (Jungkook's interview heard) and search again.
    await p.evaluate(()=>{NS.flag('heard:a_int_jk');});
    const after=await search('sehyun');
    assert.ok(after.includes('Student, 17, dies in fall at Gangnam private school'),'courier article should appear after discovery plus search');
    console.log('ok - after discovery plus search the courier article is listed');
    assert.deepEqual(errors,[],'page errors: '+errors.join('; '));
    console.log('PASS: browser spoiler regression.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
