'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const source = JSON.parse(fs.readFileSync(path.join(root, 'content/profiles.json')));
const N = {};
const context = {window:{NS:N}, setInterval(){}, console};
vm.runInNewContext(fs.readFileSync(path.join(root,'src/core.js'),'utf8'), context);
N.BASE = {profiles:source, characters:{jimin:{avatar:'official ID'}}, contacts:{example:{avatar:'contact photo'}}};
N.mergeStory();
const pairs = Array.from(N.profileAvatarPairs, p => Array.from(p));
assert.equal(pairs.length, 17);
for (const [ig,x] of pairs) {
  assert.ok(source[ig] && source[x], 'pair identities exist');
  assert.equal(N.profileAvatarPartner(ig), x);
  assert.equal(N.profileAvatarPartner(x), ig);
  assert.equal(source[ig].avatar, source[x].avatar, 'source pictures match');
}
const original = JSON.stringify(source);
const ig = 'pf_jimin', x = 'pf_jimin_ch';
const ik = 'profiles/'+ig, xk = 'profiles/'+x;
const edit = (id, fields) => {
  const changes = N.linkProfileAvatarEdits({['profiles/'+id]:{...N.rec('profiles',id),...fields}});
  Object.assign(N.DRAFT,changes);
  N.mergeStory();
  return changes;
};
let changes = edit(ig, {avatar:'data:image/png;base64,first'});
assert.deepEqual(Object.keys(changes).sort(), [ik,xk].sort());
assert.equal(N.rec('profiles',x).avatar,'data:image/png;base64,first');
assert.equal(N.rec('profiles',x).bio,source[x].bio);
edit(x, {bio:'Unpublished bio'});
changes = edit(x,{avatar:'data:image/png;base64,second'});
assert.equal(N.rec('profiles',ig).avatar,'data:image/png;base64,second');
assert.equal(N.rec('profiles',x).bio,'Unpublished bio');
assert.equal(N.rec('profiles',ig).handle,source[ig].handle);
assert.equal(N.rec('profiles',x).handle,source[x].handle);
assert.equal(N.rec('characters','jimin').avatar,'official ID');
assert.equal(N.rec('contacts','example').avatar,'contact photo');
assert.deepEqual(Object.keys(edit(x,{bio:'Another bio'})),[xk]);
edit(ig,{avatar:'none'});
assert.equal(N.rec('profiles',x).avatar,'none');
assert.deepEqual(Object.keys(edit('pf_unfiltered',{avatar:'anonymous'})),['profiles/pf_unfiltered']);
assert.equal(N.rec('profiles','pf_x_gossip').avatar,source.pf_x_gossip.avatar);
N.DRAFT = {[xk]: {...source[x],avatar:'old single-sided upload'}};
N.mergeStory();
assert.equal(N.rec('profiles',ig).avatar,'old single-sided upload');
assert.equal(N.sourceStory().profiles[ig].avatar,source[ig].avatar);
assert.equal(N.DRAFT[xk].avatar,'old single-sided upload');
N.DRAFT = {[ik]: {...source[ig],bio:'Text only'}};
N.PUB = {[xk]: {...source[x],avatar:'remote single-sided upload'}};
N.mergeStory();
assert.equal(N.rec('profiles',ig).avatar,'remote single-sided upload');
N.DRAFT = {[ik]:{__deleted:true}};
N.mergeStory();
assert.equal(N.rec('profiles',ig),undefined);
assert.equal(N.profileAvatarPartner(x),null);
assert.equal(JSON.stringify(source),original,'source records were not mutated');
console.log('PASS profile avatars: all 17 pairs, both edit directions, clearing, unrelated fields, old drafts, anonymous accounts and deleted records.');

async function checkPublishing() {
  N.DRAFT = {}; N.PUB = {}; N.mergeStory();
  N.clone = value => value === undefined ? undefined : structuredClone(value);
  N.author = {local:true, async store(value){return value;}, async load(){return {};}, async snapshot(){}}; N.safeUrl = u=>u;
  const items = new Map([['wkpj.writer.githubToken','mock-token']]);
  context.localStorage = {getItem:k=>items.get(k),setItem:(k,v)=>items.set(k,v),removeItem:k=>items.delete(k)};
  const clicks=[]; context.document = {addEventListener(t,f){if(t==='click')clicks.push(f);},querySelector(){return null;}};
  context.setTimeout=()=>0; context.clearTimeout=()=>{};
  context.TextEncoder = TextEncoder; context.TextDecoder = TextDecoder; context.atob = atob;
  context.crypto = require('node:crypto').webcrypto;
  let remote = structuredClone(source), pending, writes = 0;
  context.fetch = async (url,opt) => {
    const path = new URL(url).pathname.replace('/repos/artygguks/who-killed-park-jimin','');
    let body;
    if(path==='/git/ref/heads/main') body={object:{sha:'head'}};
    else if(path==='/git/commits/head') body={tree:{sha:'tree'}};
    else if(path==='/git/trees/tree') body={tree:[{path:'content/profiles.json',sha:'profiles'}]};
    else if(path==='/git/trees/new-tree') body={tree:[{path:pending[ig].avatar,size:100}]};
    else if(path==='/git/trees/main') body={tree:[]};
    else if(path==='/git/blobs/profiles') body={content:Buffer.from(JSON.stringify(remote)).toString('base64')};
    else if(path==='/git/blobs' && opt.method==='POST') body={sha:'image'};
    else if(path==='/git/trees' && opt.method==='POST') {
      pending=JSON.parse(JSON.parse(opt.body).tree.find(e=>e.path==='content/profiles.json').content); body={sha:'new-tree'};
    } else if(path==='/git/commits' && opt.method==='POST') body={sha:'new-commit'};
    else if(path==='/git/refs/heads/main' && opt.method==='PATCH') {
      assert.equal(JSON.parse(opt.body).force,false);
      remote=pending; writes++; body={};
    } else throw Error('Unexpected mocked route '+path);
    return {ok:true, text:async()=>JSON.stringify(body),json:async()=>body};
  };
  vm.runInNewContext(fs.readFileSync(path.join(root,'writer-merge.js'),'utf8'), context);
  vm.runInNewContext(fs.readFileSync(path.join(root,'writer-github.js'),'utf8'), context);
  edit(ig,{avatar:'data:image/png;base64,abc='});
  await N.author.store(N.DRAFT);
  remote[x].avatar='remote-conflicting-avatar';
  let outcome=await N.github.publish();
  assert.equal(outcome.done.length,0);
  assert.ok(outcome.conflicts.length>=1);
  assert.equal(writes,0);
  assert.equal(Object.keys(N.DRAFT).length,2);
  remote=structuredClone(source);
  remote[x].bio='Edited independently';
  outcome=await N.github.publish();
  assert.equal(outcome.done.length,2);
  assert.equal(outcome.conflicts.length,0);
  assert.equal(writes,1);
  assert.match(remote[ig].avatar,/^media\/writer-.*\.png$/);
  assert.equal(remote[ig].avatar,remote[x].avatar);
  assert.equal(Object.keys(N.DRAFT).length,0);
  assert.equal(remote[x].bio,'Edited independently');
  assert.equal(remote[x].handle,source[x].handle);
  // Picking a version of a linked picture must publish, and to both accounts.
  const pick=choice=>{const b={dataset:{c:0,f:0,ghPick:choice},closest:()=>null};clicks.forEach(f=>f({target:{closest:q=>q==='[data-gh-pick]'?b:null}}));};
  for(const choice of ['mine','theirs']){
    N.mergeStory(); edit(ig,{avatar:'data:image/png;base64,'+(choice==='mine'?'abd=':'abe=')}); await N.author.store(N.DRAFT);
    remote=structuredClone(remote); remote[ig].avatar='changed-on-github-'+choice;
    outcome=await N.github.publish();
    assert.equal(outcome.open.length,1,choice); assert.equal(Object.keys(N.DRAFT).length,2,choice);
    pick(choice); outcome=await N.github.publish();
    assert.equal(outcome.conflicts.length,0,choice+' publishes'); assert.equal(Object.keys(N.DRAFT).length,0,choice);
    assert.equal(remote[ig].avatar,remote[x].avatar,choice);
    if(choice==='mine') assert.match(remote[ig].avatar,/^media\/writer-/); else assert.equal(remote[ig].avatar,'changed-on-github-theirs');
  }
  console.log('PASS mocked GitHub publication: linked conflicts block both drafts; successful publish writes one shared image path.');
}
checkPublishing().catch(err=>{console.error(err);process.exitCode=1;});
