const vm=require('vm'),fs=require('fs'),assert=require('node:assert/strict');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
// Synthetic author records make this test independent of later legitimate Writer uploads.
const photo=(id,device,src,gen)=>({id,device,src,gen});
const photos=[
  photo('p_jeju_group','jimin','media/roll-example.webp'),
  photo('p_wall_jeju','jimin','media/roll-hd-wall-jeju-cc479e52.webp'),
  photo('p_council','jimin','media/writer-example.jpg'),
  photo('p_cctv1','evidence','media/writer-cctv-example.png',{s:'cctv'}),
  photo('p_wifi','jimin',undefined,{s:'note'}),
  photo('p6_hs_showcase','world'),
  photo('p_t_film1','taehyung','media/roll-example2.webp'),
  photo('p_fund_crop','world','media/roll-example3.webp'),
  photo('p_y_frame','evidence','media/roll-example4.webp'),
  photo('p_h_wall','hoseok','media/roll-example5.webp')
];
const table=arr=>Object.fromEntries(arr.map(r=>[r.id,r]));
const records={
  photos:table(photos),
  posts:table([{id:'post',by:'profile',app:'glimpse',imgs:['p_t_film1'],x:'film'}]),
  profiles:table([{id:'profile',char:'taehyung',handle:'test',app:'glimpse'}]),
  convs:table([{id:'chat',devices:['taehyung'],msgs:[{img:'p_fund_crop'}]}]),
  web:{},docs:table([{id:'doc',device:'evidence',imgs:['p_y_frame'],title:'evidence'}]),
  devices:table([{id:'taehyung',owner:'taehyung',apps:['glimpse']},{id:'jimin',owner:'jimin'},{id:'hoseok',owner:'hoseok',wallpaper:{photo:'p_h_wall'}}]),
  contacts:{},characters:{},requests:{}
};
const media=photos.map(p=>p.src).filter(Boolean);
const N={ST:records,S:{active:'jimin'},canEdit:true,esc:s=>String(s??'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'),norm:s=>String(s).toLowerCase(),safeUrl:s=>s||'',clone:structuredClone,rec:(t,id)=>N.ST[t]?.[id],list:(t,f)=>Object.values(N.ST[t]||{}).filter(f||(()=>true)),dev:id=>N.rec('devices',id),char:id=>N.rec('characters',id)||{},convTitle:c=>c.id,fullDate:s=>s,hm:s=>s,ui:{appName:a=>({photos:'Photos',glimpse:'Instagram',chirp:'X',files:'Files',messages:'Messages',safari:'Safari',evidence:'Evidence'}[a]||a)},h:{photoUrl:id=>N.rec('photos',id)?.src||'data:image/svg+xml,none'},isCctv:p=>p?.gen?.s==='cctv',photoPending:p=>!!(p&&!p.src&&p.id!=='p_courtyard_sunset'&&!['note','paper','letter','screenshot','cert','text'].includes(p.gen?.s))};
const ctx={window:{NS:N,NS_LOCAL_STUDIO:true,NS_EMBEDDED_MEDIA:Object.fromEntries(media.map(p=>[p,p]))},location:{pathname:'/'},console};vm.runInNewContext(fs.readFileSync(path.join(root,'src','author.js'),'utf8'),ctx);
const a=N.author,status=id=>a.photoReview(N.rec('photos',id)),rows=a.photoAudit();
console.log(rows.reduce((o,r)=>(o[r.status+(r.unused?' unused':' active')]=(o[r.status+(r.unused?' unused':' active')]||0)+1,o),{}));
assert.equal(status('p_jeju_group'),'review');assert.equal(status('p_wall_jeju'),'');assert.equal(status('p_council'),'');assert.equal(status('p_cctv1'),'');assert.equal(status('p_wifi'),'');assert.equal(status('p6_hs_showcase'),'missing');assert.equal(a.photoUnused(N.rec('photos','p6_hs_showcase')),true);
assert.ok(rows.find(r=>r.p.id==='p_t_film1').where.some(w=>w.dev==='taehyung'&&w.app==='glimpse'));
assert.ok(rows.find(r=>r.p.id==='p_fund_crop').where.some(w=>w.dev==='taehyung'&&w.app==='messages'));
assert.ok(rows.find(r=>r.p.id==='p_y_frame').where.some(w=>w.dev==='evidence'&&w.app==='files'));
assert.ok(rows.find(r=>r.p.id==='p_h_wall').where.some(w=>w.dev==='hoseok'&&w.app==='home'));
let html=a.view('missing');assert.ok(html.includes('data-pid="p_jeju_group"'));assert.ok(!html.includes('data-pid="p6_hs_showcase"'));assert.ok(!html.includes('data-pid="p_council"'));
const controls=new Map(),viewRoot={querySelector:s=>{if(!controls.has(s))controls.set(s,{addEventListener(){}});return controls.get(s);}};a.bind('missing',viewRoot,{rerender(){html=a.view('missing');}});
controls.get('[data-miss-dev]').onchange({target:{value:'taehyung'}});controls.get('[data-miss-app]').onchange({target:{value:'glimpse'}});assert.ok(html.includes('data-pid="p_t_film1"'));assert.ok(!html.includes('data-pid="p_jeju_group"'));
controls.get('[data-miss-status]').onchange({target:{value:'missing'}});assert.ok(!html.includes('data-pid="p_t_film1"'));
controls.get('[data-miss-status]').onchange({target:{value:''}});let p=N.rec('photos','p_t_film1');p.src='data:image/png;base64,abc';p.studioReplaced=true;assert.equal(status(p.id),'');assert.ok(!a.view('missing').includes('data-pid="p_t_film1"'));controls.get('[data-miss-done]').onchange({target:{checked:true}});assert.ok(html.includes('data-pid="p_t_film1" data-review-status="done"'));
assert.equal(a.imageReview('media/missing-photo.webp'),'missing');assert.equal(a.imageReview('media/roll-hd-wall-jeju-cc479e52.webp'),'');console.log('PASS photo-review regression fixture: status, filters, placement, inactive slots, replacement clears flag');
