'use strict';
// This is an editorial staging check, not a declaration of full game localization.
// Usage: node scripts/check-localization-review.cjs [--complete-conversations]
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = p => JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const convs = read('content/convs.json');
const meta = read('content/meta.json').main;
const dir = 'localization/review';
const files = fs.readdirSync(path.join(root,dir)).filter(p=>/^conversations-.*\.json$/.test(p)).sort();
const expected = new Map(), reviewed = new Set(), errors = [], collisions = [], overrides = [];
const decisions=read('localization/french-review.json'),resolved=new Set(),corrections=[];
const dictionaries = {fr:new Map(),es:new Map()};
// Explicitly reviewed differences for identical English text. The keyed runtime
// must preserve both values; test/trilingual.js verifies per-record lookup and
// that ambiguous English strings never enter the fallback dictionary.
const contextual = [
  {lang:'fr',source:'lol',first:'c_yoongi/y_sep3',firstText:'mdr',second:'c_center/n34',secondText:'mdrrr'},
  {lang:'es',source:'lol',first:'c_yoongi/y_sep3',firstText:'jaja',second:'c_center/n34',secondText:'jajaja'}
];
const acceptedCollisions=[];
for(const [cid,c] of Object.entries(convs)) for(const m of c.msgs||[]) {
  if(typeof m.x==='string' && m.x.trim()) expected.set(cid+'/'+m.id,m.x);
}
for(const f of files) for(const [cid,rows] of Object.entries(read(dir+'/'+f))) {
  for(const [mid,r] of Object.entries(rows)) {
    const key=cid+'/'+mid;
    if(reviewed.has(key)) errors.push('Duplicate review: '+key);
    reviewed.add(key);
    if(!expected.has(key) || expected.get(key)!==r.source) errors.push('Missing or changed English source: '+key);
    for(const lang of ['fr','es']) {
      if(typeof r[lang]!=='string'||!r[lang].trim()) {errors.push('Missing '+lang+': '+key);continue;}
      const old=dictionaries[lang].get(r.source);
      if(old && old.text!==r[lang]) {
        const collision={lang,first:old.key,second:key};
        const approved=contextual.some(c=>c.lang===lang&&c.source===r.source&&c.first===old.key&&c.second===key&&c.firstText===old.text&&c.secondText===r[lang]);
        (approved?acceptedCollisions:collisions).push(collision);
      }
      else dictionaries[lang].set(r.source,{key,text:r[lang]});
    }
    if(Object.hasOwn(meta.frenchEdits||{},r.source) && meta.frenchEdits[r.source]!==r.fr){
      const d=decisions[key];
      if(!d||d.author!==meta.frenchEdits[r.source]||d.proposal!==r.fr) overrides.push(key);
      else {
        resolved.add(key);
        if(d.display){
          if(!d.display.trim()||!d.reason?.trim())errors.push('Unexplained correction '+key);
          corrections.push(key);
        }
      }
    }
  }
}
const missing=[...expected.keys()].filter(k=>!reviewed.has(k));
console.log(JSON.stringify({totalTextMessages:expected.size,reviewedMessages:expected.size-missing.length,
  missingMessages:missing.length,reviewFiles:files.length,sourceKeyCollisions:collisions, acceptedContextualCollisions:acceptedCollisions,
  reviewedOverrides:resolved.size,corrections,
  retiredDecisions:Object.keys(decisions).filter(k=>!resolved.has(k)),
  existingFrenchOverridesRequiringReview:overrides,errors},null,2));
if(process.argv.includes('--complete-conversations') && missing.length) {
  console.error('Conversation editorial coverage is incomplete. Do not release Spanish.');
  process.exitCode=1;
}
if(errors.length) process.exitCode=1;
if(process.argv.includes('--complete-conversations') && (collisions.length||overrides.length)) {
  console.error('Resolve per-context dictionary collisions and French overrides before integration.');
  process.exitCode=1;
}
