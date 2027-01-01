/* Every media path in every record, on every phone and app, must point to a real, complete file. */
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.join(__dirname, '..'), files = new Set(fs.readdirSync(path.join(root, 'media')).map(f => 'media/' + f));
const story = {}; for (const f of fs.readdirSync(path.join(root, 'content')).filter(f => f.endsWith('.json'))) story[f.slice(0, -5)] = JSON.parse(fs.readFileSync(path.join(root, 'content', f), 'utf8'));
const refs = new Map(), broken = [];
(function walk(v, at) {
  if (typeof v === 'string') { if (/^media\//.test(v)) refs.set(v, (refs.get(v) || []).concat(at)); }
  else if (v && typeof v === 'object') for (const k in v) walk(v[k], at ? at + '/' + k : k);
})(story, '');
for (const [file, used] of refs) if (!files.has(file)) broken.push(file + ' is missing, used by ' + used.join(', '));
/* Cut-off uploads: check how each format starts and ends. */
const whole = {
  jpg: b => b[0] === 0xff && b[1] === 0xd8 && b.lastIndexOf(Buffer.from([0xff, 0xd9])) > 0,
  png: b => b.readUInt32BE(0) === 0x89504e47 && b.includes('IEND'),
  webp: b => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' && b.readUInt32LE(4) + 8 <= b.length
};
whole.jpeg = whole.jpg;
for (const file of files) {
  const check = whole[file.split('.').pop().toLowerCase()]; if (!check) continue;
  const b = fs.readFileSync(path.join(root, file)); let ok = false; try { ok = b.length > 64 && check(b); } catch {}
  if (!ok) broken.push(file + ' is incomplete or not the format its name says');
}
/* Photo records: nothing points to a photo that does not exist, and an uploaded picture is never marked as missing. */
const photo = (id, at) => { if (id && !story.photos[id]) broken.push(at + ' uses unknown photo ' + id); };
for (const t of ['posts', 'docs']) for (const r of Object.values(story[t])) for (const id of r.imgs || []) photo(id, t + '/' + r.id);
for (const c of Object.values(story.convs)) for (const m of c.msgs || []) photo(m.img, 'convs/' + c.id + '/' + m.id);
for (const d of Object.values(story.devices)) photo(d.wallpaper?.photo, 'devices/' + d.id);
for (const w of Object.values(story.web)) { photo(w.img, 'web/' + w.id); for (const g of w.gallery || []) photo(g.img, 'web/' + w.id); }
for (const p of Object.values(story.photos)) if (p.studioReplaced && (!p.src || p.pending)) broken.push('photos/' + p.id + ' was uploaded in the Writer but has no picture');
assert.deepEqual(broken, [], 'Broken media:\n' + broken.join('\n'));
console.log('Media integrity: ' + files.size + ' files, ' + refs.size + ' used in ' + [...refs.values()].flat().length + ' places; none missing or cut off.');
