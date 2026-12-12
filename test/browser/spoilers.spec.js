/* Browser check for SP-02 (not part of scripts/check.sh: CI has no Chrome).
   Author decision (2 Dec): searching Sehyun is allowed from the very start.
   Starts a new game through the normal UI only, opens Safari on the work phone, searches "sehyun"
   and asserts the 2025 article is found, with no locked message.

   Run (from the repository root, after `bash scripts/check.sh` has built _site/):
     (cd _site && python3 -m http.server 8765) &
     PLAYWRIGHT=/opt/node22/lib/node_modules/playwright CHROME=/usr/bin/google-chrome \
       BASE_URL=http://localhost:8765/ node test/browser/spoilers.spec.js
   All three variables are optional and default to the values above. */
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const URL_=process.env.BASE_URL||'http://localhost:8765/';
(async()=>{
  const browser=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME,args:['--no-sandbox']}:{});
  try{
    const p=await browser.newPage({viewport:{width:430,height:900}});
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.goto(URL_);await p.waitForTimeout(2500);
    await p.locator('[data-lang=en]').click();await p.waitForTimeout(800);
    await p.getByText('I understand · begin').click();await p.waitForTimeout(1500);
    // Practice step: save the practice message (right-click opens the same menu as a long press).
    await p.getByText('I left your ticket').click({button:'right'});await p.waitForTimeout(500);
    await p.getByText('Save to Evidence').first().click();await p.waitForTimeout(800);
    for(let i=0;i<6&&!await p.getByText('Start investigation',{exact:true}).isVisible();i++){await p.getByText('Continue',{exact:true}).click();await p.waitForTimeout(600);}
    await p.getByText('Start investigation').click();await p.waitForTimeout(9000);
    await p.locator('.brief .go.on').click();await p.waitForTimeout(2500);
    // Swipe up to unlock.
    await p.mouse.move(215,880);await p.mouse.down();await p.mouse.move(215,600,{steps:8});await p.mouse.move(215,200,{steps:8});await p.mouse.up();await p.waitForTimeout(1500);
    await p.locator('button[data-a=openApp]',{hasText:'Safari'}).click();await p.waitForTimeout(1200);
    const search=async q=>{const i=p.locator('input[aria-label=Address]');await i.click();await i.fill(q);await i.press('Enter');await p.waitForTimeout(1200);return p.innerText('body');};
    const text=await search('sehyun');
    assert.ok(/Search results/i.test(text),'search results page not shown');
    assert.ok(/Choi Sehyun wins the regional mathematics olympiad/.test(text),'fair-play name page should still match');
    assert.ok(text.includes('Student, 17, dies in fall at Gangnam private school'),'searching Sehyun at the start should find the 2025 article');
    assert.ok(!/locked|unavailable|not yet/i.test(text.replace(/Lab still can.t get into his phone/,'')),'search must not show a locked message');
    console.log('ok - at the start, searching "sehyun" finds the 2025 article (normal UI only)');
    assert.deepEqual(errors,[],'page errors: '+errors.join('; '));
    console.log('PASS: browser spoiler regression.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
