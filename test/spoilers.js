/* Spoiler regression tests on the RELEASE build (_site/index.html, after progression.py).
   Each fix must be unavailable just before its trigger and available just after.
   Run after `python3 prepare-player.py` (scripts/check.sh does this). Plain Node, no browser. */
'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('_site/index.html','utf8');
const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const ctx={console,atob,btoa,Date,setInterval:()=>0,setTimeout:()=>0,clearTimeout:()=>{},clearInterval:()=>{},URL,URLSearchParams,TextEncoder,TextDecoder,location:{protocol:'http:',search:'',hostname:'localhost'},navigator:{},document:{documentElement:{},querySelector:()=>null},localStorage:{getItem:()=>null,setItem:()=>{}},window:null};
ctx.window=ctx;vm.createContext(ctx);
const pick=p=>{const s=scripts.find(p);assert.ok(s,'release script missing');return s;};
vm.runInContext(pick(s=>s.startsWith('window.NS_STORY_ROWS=')),ctx);
vm.runInContext(pick(s=>s.includes('/* util.js')),ctx);
vm.runInContext(pick(s=>s.includes('/* core.js')),ctx);
vm.runInContext(pick(s=>s.includes('Bundled translations keyed by the English display text')),ctx);
for(const s of scripts.filter(s=>s.startsWith('Object.assign(window.NS_LOCALES.fr,')))vm.runInContext(s,ctx);
const N=ctx.NS,FR=ctx.NS_LOCALES.fr;
N.BASE=N.decodeStory(ctx.NS_STORY_ROWS);N.mergeStory();
const fresh=flags=>{N.S=N.freshState();Object.assign(N.S.flags,{introDone:1,'in:seokjin_work':1},flags||{});};
const rec=(t,id)=>N.rec(t,id);
const visible=(id,dev)=>N.visible(rec('web',id),dev||'seokjin_work');
const noName=(label,en)=>{
  assert.ok(!/seokjin/i.test(en),label+' (EN) names Seokjin: '+en);
  assert.ok(FR[en],label+' has no French entry: '+en);
  assert.ok(!/seokjin/i.test(FR[en]),label+' (FR) names Seokjin: '+FR[en]);
};
let n=0;const ok=m=>{n++;console.log('ok - '+m);};

/* SP-01: tl_note stays hidden until the r_contra lead is available (not completed). */
{
  const tl=rec('timeline','tl_note'),lead=rec('requests','r_contra');
  fresh({'view:n_sjw_roof':1});
  assert.ok(!N.okReal(tl.req),'tl_note must be hidden with only view:n_sjw_roof');
  assert.ok(!N.okReal(lead.req),'r_contra must not be available at the start');
  // Satisfy every r_contra condition (first alternative of each), except one: still hidden.
  const need=(Array.isArray(lead.req)?lead.req:[lead.req]).map(r=>String(r).split('|')[0]);
  fresh({'view:n_sjw_roof':1});
  need.slice(1).forEach(f=>N.S.flags[f]=1);
  assert.ok(!N.okReal(lead.req)&&!N.okReal(tl.req),'one missing r_contra condition keeps tl_note hidden');
  N.S.flags[need[0]]=1;
  assert.ok(N.okReal(lead.req),'r_contra available');
  assert.ok(!N.S.reqDone.r_contra,'r_contra is NOT completed');
  assert.ok(N.okReal(tl.req),'tl_note visible once r_contra is available (without completing it)');
  delete N.S.flags['view:n_sjw_roof'];
  assert.ok(!N.okReal(tl.req),'tl_note still needs view:n_sjw_roof');
  assert.ok(N.okReal(rec('notes','n_sjw_roof').req),'the work-phone note itself stays available');
  ok('SP-01 tl_note gated on r_contra availability plus view:n_sjw_roof');
}

/* SP-02: 2025 pages need a legitimate discovery of Sehyun AND the search. */
{
  const pages=['w_courier_2025','w_hanseong_stmt25'];
  const hidden2025=Object.values(N.BASE.web).filter(w=>w.hidden&&String(w.t).startsWith('2025'));
  assert.deepEqual(hidden2025.map(w=>w.id).sort(),pages.slice().sort(),'unexpected hidden 2025 pages');
  const kws=['sehyun','kim sehyun','student died 2025','hanseong 2025','scholarship student death','hanseong fall','2025 hanseong'];
  const discoveries=['heard:a_int_jk','saved:m:c_jt:name','seen:m:c_jt:name','saved:notes:n_tae_letter','view:n_tae_letter'];
  for(const id of pages){
    const w=rec('web',id);
    for(const kw of kws.filter(k=>w.kw.includes(k))){
      fresh();N.searched(kw);assert.ok(N.has('search:'+kw),'search flag set');
      assert.ok(!visible(id),id+' reachable from search "'+kw+'" alone');
      for(const d of discoveries){
        fresh({[d]:1});assert.ok(!visible(id),id+' reachable from discovery '+d+' without the search');
        N.searched(kw);assert.ok(visible(id),id+' not reachable after '+d+' plus search "'+kw+'"');
      }
    }
    // Ordinary pages and fair-play name mentions are still reachable at the start.
    fresh();assert.ok(!visible(id));
  }
  fresh();for(const id of ['w_maths','w_hanseong_robotics'])assert.ok(visible(id),id+' fair-play mention must stay');
  // The discovery flags are earliest honest ones: the Jimin archived thread or Jungkook's interview, never the courier page itself.
  assert.ok(!JSON.stringify(rec('web','w_courier_2025').req).includes('w_courier_2025'));
  ok('SP-02 2025 pages need discovery AND search; fair-play pages unchanged');
}

/* SP-04: archived-phone card names no officer. */
{
  const d=rec('devices','sehyun');
  for(const f of ['label','source','sub'])noName('sehyun '+f,d[f]);
  assert.ok(!/\bDet\./.test(d.sub)&&!/\bDet\./.test(FR[d.sub]),'no officer title on the card');
  assert.ok(JSON.stringify(N.BASE.devices.sehyun).includes('Hyung'),'Hyung call history kept');
  ok('SP-04 archive card has no officer name (EN/FR)');
}

/* SP-05: r_contra lead card and hint do not name Seokjin. */
{
  const q=rec('requests','r_contra'),hn=rec('hints','h_contra');
  noName('r_contra title',q.title);noName('r_contra ask',q.ask);
  q.brief.split('\n\n').forEach(p=>noName('r_contra brief paragraph',p));
  noName('r_contra brief',q.brief);
  q.groups.forEach(g=>noName('r_contra group label',g.label));
  hn.steps[0].length&&noName('h_contra step 1',hn.steps[0]);
  assert.equal(JSON.stringify(q.groups.map(g=>g.any)),JSON.stringify([['t:t_transfer','t:t_alone','notes:n_sjw_roof'],['docs:d_access_log','docs:d_file2025','docs:d_stmt_librarian','notes:n_sjw_roof']]),'accepted evidence unchanged');
  ok('SP-05 r_contra card and hint are neutral (EN/FR), gate and accepted evidence unchanged');
}

/* French fix: poi:inv_namjoon:0 */
{
  const x=rec('poi','inv_namjoon').lines[0].x;
  assert.equal(x,'Assisting on 2026-HS-0211.');
  assert.ok(FR[x]&&!/Seconde|Seokjin/.test(FR[x]),'inv_namjoon line 0 French: '+FR[x]);
  ok('inv_namjoon:0 French reads naturally: '+FR[x]);
}

/* The story is still solvable: both endings, every lead and interview. */
for(const path of ['canon','alt']){
  fresh();N.S=N.freshState();
  const r=N.solve({path});
  assert.ok(r.flags['ending:'+path],'ending '+path+' unreachable');
  assert.ok(N.list('requests').every(q=>r.flags['req:'+q.id]),'a lead is unreachable on '+path);
  assert.ok(N.list('interviews').every(q=>r.flags['iv:'+q.id]),'a follow-up is unreachable on '+path);
  assert.ok(r.flags['view:n_sjw_roof']&&r.flags['req:r_contra'],'roof note and r_contra still discoverable on '+path);
}
ok('solver completes both endings');
console.log('PASS: '+n+' spoiler checks.');
