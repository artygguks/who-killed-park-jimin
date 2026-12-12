'use strict';
// Draft audit. Run from any directory. --complete deliberately fails until all text messages have ES copy.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = p => JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const source = read('content/convs.json');
const draft = read('localization/es/conversations.json').conversations;
const review = read('localization/fr/review.json');
const missing=[], errors=[];
let total=0, matched=0;
for (const [cid, conv] of Object.entries(source)) {
  for (const msg of conv.msgs) {
    if (typeof msg.x !== 'string' || !msg.x.trim()) continue;
    total++;
    const key=cid+'/'+msg.id;
    const row=draft[cid]?.[msg.id];
    if (!row) { missing.push(key); continue; }
    if (row.source !== msg.x) errors.push('Changed source: '+key);
    else if (typeof row.es !== 'string' || !row.es.trim()) errors.push('Empty ES: '+key);
    else matched++;
  }
}
for (const [cid, conv] of Object.entries(draft)) {
  for (const mid of Object.keys(conv)) {
    if (!source[cid]?.msgs.some(m=>m.id===mid && typeof m.x==='string' && m.x.trim())) errors.push('Orphan: '+cid+'/'+mid);
  }
}
for (const row of review.entries) {
  const msg=source[row.conversation]?.msgs.find(m=>m.id===row.message);
  if (!msg || msg.x!==row.source) errors.push('Stale FR proposal: '+row.conversation+'/'+row.message);
}
console.log('ES private-message coverage: '+matched+'/'+total+'; missing '+missing.length);
console.log('FR review proposals: '+review.entries.length+' (not applied)');
if (process.argv.includes('--list')) console.log(missing.join('\n'));
if (errors.length) console.error(errors.join('\n'));
if (errors.length || (process.argv.includes('--complete') && missing.length)) process.exitCode=1;
