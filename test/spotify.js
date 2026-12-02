/* Music-library data, optional evidence and ownership regressions. Run after node build.js. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),story=JSON.parse(fs.readFileSync(path.join(root,'test/story.plain.json')));
const ctx={console,Date,Intl,setTimeout:()=>0,clearTimeout:()=>{},setInterval:()=>0,localStorage:{getItem:()=>null,setItem:()=>{},removeItem:()=>{}},
  document:{body:{nodeType:0},documentElement:{}},MutationObserver:class{observe(){}},atob:s=>Buffer.from(s,'base64').toString('binary')};
ctx.window=ctx;vm.createContext(ctx);
for(const file of ['util','core','locale-data','reader'])vm.runInContext(fs.readFileSync(path.join(root,'src',file+'.js'),'utf8'),ctx,{filename:file+'.js'});
const N=ctx.NS;N.BASE=story;N.mergeStory();N.S=N.freshState();N.save=()=>{};
let lastRoute;N.ui={appName:a=>a,go:r=>{lastRoute=r;},toast:()=>{},rerender:()=>{}};
N.h={nav:()=>'<div class="nav"></div>',lp:k=>' data-lp="'+N.esc(k)+'"',empty:x=>'<p>'+N.esc(x)+'</p>'};N.apps={};N.appIconSvg=()=>'';N.openItem=()=>{};
vm.runInContext(fs.readFileSync(path.join(root,'src/app-spotify.js'),'utf8'),ctx,{filename:'app-spotify.js'});
const enabled=Object.values(story.devices).filter(d=>d.apps.includes('spotify')).map(d=>d.id).sort();
assert.deepEqual(enabled,['hoseok','jimin','sehyun','taehyung']);
for(const d of Object.values(story.devices))assert.equal(d.home.flat().includes('spotify'),enabled.includes(d.id));
const trackIds=new Set(),entryIds=new Set();
for(const p of Object.values(story.playlists)){
  assert.ok(enabled.includes(p.device),p.id);assert.ok(p.t<=story.devices[p.device].now,p.id);
  for(const f of ['title','description'])assert.equal(typeof p.fr[f],'string',p.id+' '+f);
  for(const who of p.collaborators||[])assert.ok(typeof who==='string'&&story.characters[who],p.id+' collaborator');
  for(const t of p.tracks){
    assert.ok(!trackIds.has(t.id),t.id);trackIds.add(t.id);
    assert.ok(t.title&&t.artist&&t.album&&Number.isInteger(t.year),t.id);
    assert.ok(t.added>=p.t&&t.added<=story.devices[p.device].now,t.id+' date');
    assert.ok(t.year<=Number(t.added.slice(0,4)),t.id+' release year');
    assert.ok(typeof t.addedBy==='string'&&story.characters[t.addedBy]&&[p.device,...p.collaborators].includes(t.addedBy),t.id+' addedBy');
    assert.ok(!t.audio&&!t.src,t.id+' no music playback');
  }
}
for(const l of Object.values(story.listening)){
  assert.ok(enabled.includes(l.device));if(l.partial){assert.equal(l.device,'hoseok');assert.equal(l.recent.length,0);assert.equal(l.liked.length,0);}else assert.ok(l.recent.length>=8,l.id+' history');
  for(const e of [...l.liked,...l.recent]){
    assert.ok(!entryIds.has(e.id),e.id);entryIds.add(e.id);
    const p=story.playlists[e.playlist],t=p?.tracks.find(x=>x.id===e.track);
    assert.ok(p&&p.device===l.device&&t,e.id+' reference');
    assert.ok(e.t>=t.added&&e.t<=story.devices[l.device].now,e.id+' timestamp');
  }
}
assert.equal(Object.keys(story.listening).length,enabled.length);
// These intentionally asymmetric libraries must reflect actual data, not padded counters.
const librarySizes=enabled.map(id=>Object.values(story.playlists).filter(p=>p.device===id));
for(const sizes of [librarySizes.map(p=>p.length),librarySizes.map(p=>p.reduce((n,x)=>n+x.tracks.length,0)),enabled.map(id=>story.listening['listen_'+id].recent.length),enabled.map(id=>story.listening['listen_'+id].liked.length)])assert.equal(new Set(sizes).size,enabled.length,'distinct library sizes');
function walk(v){if(typeof v==='string')assert.ok(!/^(?:saved:|seen:|view:)?(?:playlists|listening):/.test(v),'optional music in required progression: '+v);else if(v&&typeof v==='object')Object.values(v).forEach(walk);}
for(const table of ['requests','events','interviews','deduction','dialogues','hints','board'])walk(story[table]);
const p=N.rec('playlists','pl_j_practice'),t=p.tracks[0],key='playlists:'+p.id+':'+t.id,l=N.rec('listening','listen_jimin'),entry='listening:'+l.id+':'+l.recent[0].id;
assert.equal(N.itemInfo(key),null,'device must be authorized');
N.S.flags['dev:jimin']=1;assert.equal(N.itemInfo(key),null,'device must have been unlocked');
N.D('jimin').unlocked=true;N.S.active='jimin';
assert.ok(N.itemInfo(key));assert.ok(N.itemInfo(entry));assert.equal(N.spotify.visible(p,'taehyung'),false);
const orig=t.added;t.added='2027-01-01T12:00';assert.equal(N.itemInfo(key),null);t.added=orig;
p.req='music-test-gate';assert.equal(N.itemInfo(key),null);assert.equal(N.itemInfo(entry),null);delete p.req;
t.req='music-test-track';assert.equal(N.itemInfo(key),null);delete t.req;
assert.equal(N.itemInfo(key+':extra'),null);assert.equal(N.itemInfo('playlists:'+p.id+':'),null);assert.equal(N.itemInfo(entry+':extra'),null);
const flags=JSON.stringify(N.S.flags);assert.equal(N.saveItem(key),true);assert.equal(N.saveItem(entry),true);assert.equal(N.saveItem(key),false);
assert.equal(JSON.stringify(N.S.flags),flags,'music bookmarks do not unlock progression');
N.openItem(key);assert.equal(lastRoute.dev,'jimin');assert.equal(lastRoute.stack[1].track,t.id);
N.openItem(entry);assert.equal(lastRoute.stack[1].entry,l.recent[0].id);
for(const lang of ['en','fr']){
  N.setLanguage(lang);
  const c={devId:'jimin'};
  const home=N.apps.spotify.render({v:'root',tab:'home'},c);assert.ok(home.includes(lang==='fr'?'Retour à l’entraînement':'Back to practice'));assert.ok(home.includes(lang==='fr'?'Titres likés':'Liked Songs'));assert.ok(home.includes('data-a="spHomeChip"'));assert.ok(home.includes('Tinashe'));assert.ok(!home.includes(lang==='fr'?'Tes disques du dimanche':'Your Sunday records'),'Jimin must not get Taehyung\'s Home');
  const detail=N.apps.spotify.render({v:'track',id:p.id,track:t.id},c);assert.ok(detail.includes(t.title)&&detail.includes(t.artist));assert.ok(!detail.includes('<audio'));
  const e=l.recent[0],played=N.apps.spotify.render({v:'track',id:e.playlist,track:e.track,entryKey:entry},c);assert.ok(played.includes(lang==='fr'?'Écouté le':'Played on'));assert.ok(played.includes(lang==='fr'?'Retirer des preuves':'Remove from Evidence'));
  const forged=N.apps.spotify.render({v:'track',id:p.id,track:t.id,entryKey:entry},c);assert.ok(!forged.includes('sp-listen-stamp'));
  const search=N.apps.spotify.render({v:'root',tab:'search',q:'Tinashe'},c);assert.ok(search.includes('value="Tinashe"')&&search.includes('sp-no-results'));
  const other=N.apps.spotify.render({v:'playlist',id:'pl_s_study'},c);assert.ok(!other.includes('Take Five'),'wrong-phone route must not expose tracks');
}
const shared=N.rec('playlists','pl_h_practice');
assert.deepEqual(JSON.parse(JSON.stringify(shared.collaborators)),['jimin']);
assert.deepEqual(JSON.parse(JSON.stringify(shared.tracks.map(({id,...track})=>track))),JSON.parse(JSON.stringify(p.tracks.map(({id,...track})=>track))));
assert.equal(N.itemInfo('playlists:'+shared.id),null);
N.S.flags['dev:hoseok']=1;N.D('hoseok').unlocked=true;N.S.active='hoseok';
assert.ok(N.itemInfo('playlists:'+shared.id));
assert.equal(N.spotify.visible(p,'hoseok'),false);
for(const lang of ['en','fr']){
  N.setLanguage(lang);
  const c={devId:'hoseok'};
  const home=N.apps.spotify.render({v:'root',tab:'home'},c);assert.ok(home.includes(lang==='fr'?'Playlist de répétition partagée':'Shared practice playlist'));
  const detail=N.apps.spotify.render({v:'playlist',id:shared.id},c);assert.ok(detail.includes(lang==='fr'?'Playlist collaborative':'Collaborative playlist'));assert.ok(detail.includes('Tinashe'));
  const history=N.apps.spotify.render({v:'history'},c);assert.ok(history.includes(lang==='fr'?'Ces informations n’ont pas été récupérées':'This information was not recovered'));
}
console.log('Spotify data, snapshot/ownership gates, bilingual routes and optional bookmarks passed.');
