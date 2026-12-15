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

/* SP-02 (author decision, 2 Dec): the 2025 pages open from the search alone, even at the start.
   They stay out of sight until the player actually searches for them. */
{
  const pages=['w_courier_2025','w_hanseong_stmt25'];
  const hidden2025=Object.values(N.BASE.web).filter(w=>w.hidden&&String(w.t).startsWith('2025'));
  assert.deepEqual(hidden2025.map(w=>w.id).sort(),pages.slice().sort(),'unexpected hidden 2025 pages');
  for(const id of pages){
    const w=rec('web',id);
    fresh();assert.ok(!visible(id),id+' visible before any search');
    for(const kw of String(w.req).split('|').filter(c=>c.startsWith('search:')).map(c=>c.slice(7))){
      fresh();N.searched(kw);assert.ok(visible(id),id+' should open from the search "'+kw+'" at the start');
    }
  }
  fresh();for(const id of ['w_maths','w_hanseong_robotics'])assert.ok(visible(id),id+' fair-play mention must stay');
  ok('SP-02 2025 pages open from the search alone (author decision); fair-play pages unchanged');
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
  for (const pair of q.proofPairs) assert.ok(N.requestProof(q,pair).ok,'matching independent exhibits');
  assert.equal(N.requestProof(q,['notes:n_sjw_roof']).ok,false,'a note cannot corroborate itself');
  assert.equal(N.requestProof(q,['t:t_alone','docs:d_access_log']).ok,false,'a dated record about another claim is insufficient');
  ok('SP-05 neutral lead and hint in EN/FR; independent sources must address the same claim');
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


// #57 and the second round (14 Dec): Jaehyun's and Mingyu's recordings and phones arrive only
// through the reader's choice after the 2025 footage, one step at a time, never as early clues.
{
  const ids=['jaehyun','mingyu'];
  const chat=rec('convs','c_jaehyun_mingyu');
  assert.equal(JSON.stringify(chat.members),JSON.stringify(ids));
  assert.equal(JSON.stringify(chat.devices),JSON.stringify(ids));
  assert.ok(!rec('events','e_witness_phones'),'no handover of both phones at once');
  fresh();
  for (const id of ids) {
    assert.ok(!N.devAuthorized(id));
    assert.ok(!N.visible(rec('audio','a_int_'+id),'seokjin_work'));
  }
  assert.ok(!N.visible(chat,'jaehyun'));
  assert.equal(N.itemInfo('m:c_jaehyun_mingyu:wm32'),null);
  N.S.clock={t:'2026-02-13T23:10',at:Date.now()};
  N.S.flags['req:r_last']=1;N.S.flags['phase:2']=1;
  for (const id of ids) assert.ok(!N.visible(rec('audio','a_int_'+id),'seokjin_work'));
  N.S.flags.lead_photo_open=1;
  assert.ok(!N.visible(rec('audio','a_int_jaehyun'),'seokjin_work'),'Jaehyun is confronted only once the photo lead is proved');
  N.S.flags['req:r_photo']=1;
  assert.ok(N.visible(rec('audio','a_int_jaehyun'),'seokjin_work'));
  N.S.flags['req:r_social']=1;N.S.flags['phase:6']=1;N.S.flags.footage_delivered=1;N.S.flags['view:d_cctv_2025']=1;
  N.S.clock={t:'2026-02-21T02:58',at:Date.now()};
  assert.ok(!N.visible(rec('audio','a_int_mingyu'),'seokjin_work'),'the footage alone does not hand over Mingyu');
  assert.ok(N.okReal(rec('events','e_footage_three').when),'Seokjin reports the three on camera');
  N.S.flags.ask_round2=1;
  const round=rec('dialogues','dl_round2');
  assert.ok(N.okReal(round.req));
  const jae=round.opts.find(o=>o.lead==='jae'), mg=round.opts.find(o=>o.lead==='mingyu');
  assert.ok(jae.then.some(a=>a.device==='jaehyun')&&!mg.then.some(a=>a.device),'choosing Mingyu hands over his recording, not his phone');
  N.S.flags.lead_mingyu_open=1;
  assert.ok(N.visible(rec('audio','a_int_mingyu'),'seokjin_work'));
  assert.ok(!N.okReal(rec('events','e_mingyu_phone').when),'his phone waits for the follow-up');
  assert.ok(!N.okReal(rec('requests','r_mingyu').req),'his report waits for his phone');
  N.S.flags['iv:iv_mingyu']=1;
  assert.ok(N.okReal(rec('events','e_mingyu_phone').when));
  assert.ok(!N.visible(chat,'mingyu'),'conversation waits for device authorization');
  for(const id of ids) N.S.flags['dev:'+id]=1;
  for(const id of ids) {
    assert.ok(N.devAuthorized(id));
    assert.ok(N.visible(chat,id));
    assert.ok(chat.msgs.every(m=>m.t<=N.dev(id).now));
  }
  const users=Object.values(N.BASE.requests).filter(r=>/dev:jaehyun|dev:mingyu|in:jaehyun|in:mingyu/.test(JSON.stringify(r.req))).map(r=>r.id).sort();
  assert.equal(JSON.stringify(users),JSON.stringify(['r_jae_night','r_mingyu']),'only the second-round reports need these phones');
  ok('Second round: Jaehyun and Mingyu staged by the reader’s choice; phones one at a time');
}
