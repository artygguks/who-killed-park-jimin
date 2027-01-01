/* Chronology checks. Run after node build.js (reads test/story.plain.json).
   Usage: node test/chronology.js [--release] [--all]
     --release  read the progression-gated story from _site/index.html (after prepare-player.py)
     --all      print every warning instead of the first few per check
   Errors fail the run. Warnings never do: they are suspicious items or things for the author to decide.
   All story times are naive ISO strings in South Korean local time (KST, UTC+9): YYYY-MM-DDTHH:MM, no zone suffix. */
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname, '..');
const ARGS = process.argv.slice(2), SHOW_ALL = ARGS.includes('--all');

function loadStory() {
  if (ARGS.includes('--release')) {
    const html = fs.readFileSync(path.join(root, '_site/index.html'), 'utf8');
    const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m => m[1]);
    const ctx = { console, atob, btoa, Date, setInterval: () => 0, setTimeout: () => 0, clearTimeout() {}, clearInterval() {}, URL, URLSearchParams, TextEncoder, TextDecoder, location: { protocol: 'http:', search: '', hostname: 'localhost' }, navigator: {}, document: { documentElement: {}, querySelector: () => null }, localStorage: { getItem: () => null, setItem() {} }, window: null };
    ctx.window = ctx; vm.createContext(ctx);
    for (const q of [scripts.find(s => s.startsWith('window.NS_STORY_ROWS=')), scripts.find(s => s.includes('/* util.js')), scripts.find(s => s.includes('/* core.js'))]) vm.runInContext(q, ctx);
    return ctx.NS.decodeStory(ctx.NS_STORY_ROWS);
  }
  const file = path.join(root, 'test/story.plain.json');
  if (!fs.existsSync(file)) { console.error('test/story.plain.json is missing: run node build.js first.'); process.exit(2); }
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}
const S = loadStory();
const errors = [], warnings = [];
const err = (check, where, msg) => errors.push({ check, where, msg });
const warn = (check, where, msg) => warnings.push({ check, where, msg });

/* ---------- time helpers ---------- */
const ISO = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const dim = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
function validDate(y, m, d) { return m >= 1 && m <= 12 && d >= 1 && d <= dim(y, m); }
function weekday(y, m, d) { return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); }
function parseISO(s) {
  const m = ISO.exec(s); if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  if (!validDate(y, mo, d) || h > 23 || mi > 59) return null;
  return { y, mo, d, h, mi, ms: Date.UTC(y, mo - 1, d, h, mi) };
}
const msOf = s => { const p = parseISO(s); return p ? p.ms : NaN; };
const addMin = (s, n) => { const dt = new Date(msOf(s) + n * 60000); return dt.toISOString().slice(0, 16); };
const hasDev = (d, id) => d === id || (Array.isArray(d) && d.includes(id));
const recs = t => Object.values(S[t] || {});
const msgRef = (c, m) => 'convs:' + c.id + ':' + m.id;

/* ---------- (d) timestamps parse, one KST convention ---------- */
const TIME_KEYS = new Set(['t', 'start', 'end', 'delAt', 'created', 'clock', 'now', 'socialNow', 'caseStart']);
let timeFields = 0;
function walkTimes(o, where, key) {
  if (typeof o === 'string') {
    const looks = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(o);
    if (/(^|\.)gen$/.test(where.replace(/\.ts$/, '')) && key === 'ts') return;      // on-image overlay text of generated stills: checked separately below
    if (looks || (TIME_KEYS.has(key) && /^\d{4}-\d{2}-\d{2}/.test(o))) {
      timeFields++;
      if (!ISO.test(o)) {
        if (/(Z|[+-]\d{2}:?\d{2})$/.test(o) || /:\d{2}:\d{2}/.test(o)) err('d-time', where, 'not the story convention YYYY-MM-DDTHH:MM in KST (has zone or seconds): ' + o);
        else err('d-time', where, 'timestamp does not match YYYY-MM-DDTHH:MM: ' + o);
      } else if (!parseISO(o)) err('d-time', where, 'impossible calendar date or time: ' + o);
    }
  } else if (Array.isArray(o)) o.forEach((x, i) => walkTimes(x, where + '[' + i + ']', key));
  else if (o && typeof o === 'object') for (const k in o) walkTimes(o[k], where + '.' + k, k);
}
for (const t of Object.keys(S)) if (t !== 'bible') for (const r of recs(t)) walkTimes(r, t + ':' + r.id, '');
// generated CCTV stills print "YYYY-MM-DD HH:MM:SS" on the image: the minute must match the record time or caption
for (const p of recs('photos')) {
  const ts = p.gen && p.gen.ts, m = ts && /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}):\d{2}$/.exec(ts);
  if (ts && !m) { err('d-time', 'photos:' + p.id, 'overlay timestamp has an unexpected format: ' + ts); continue; }
  if (!m) continue;
  const said = /(\d{2}:\d{2})/.exec((p.cap || '') + ' ' + (p.alt || ''));
  if (said && said[1] !== m[2]) warn('d-time', 'photos:' + p.id, 'overlay says ' + m[2] + ' but the caption says ' + said[1]);
  if (p.t && p.t.slice(0, 10) === m[1] && p.t.slice(11) !== m[2]) warn('d-time', 'photos:' + p.id, 'overlay minute ' + m[2] + ' differs from record time ' + p.t);
  if (p.t && p.t.slice(0, 10) < m[1]) err('d-time', 'photos:' + p.id, 'overlay date ' + m[1] + ' is after the record date ' + p.t);
}
walkTimes(S.meta && S.meta.main && S.meta.main.caseStart, 'meta:main.caseStart', 'caseStart');
// tables where every record must carry a time
for (const t of ['calls', 'audio', 'mails', 'notes', 'docs', 'photos', 'posts', 'timeline'])
  for (const r of recs(t)) if (!r.t) (t === 'photos' || t === 'audio' ? warn : err)('d-time', t + ':' + r.id, 'record has no t');
for (const c of recs('convs')) for (const m of c.msgs) if (!m.t) err('d-time', msgRef(c, m), 'message has no t');
for (const c of recs('cal')) { if (!c.start) err('d-time', 'cal:' + c.id, 'no start'); else if (c.end && c.end < c.start) err('d-time', 'cal:' + c.id, 'ends before it starts'); }
for (const r of recs('notes')) if (r.created && r.t && r.created > r.t) err('d-time', 'notes:' + r.id, 'created ' + r.created + ' is after its last-edited time ' + r.t);
for (const d of recs('devices')) {
  for (const k of ['now', 'socialNow']) if (d[k] && !parseISO(d[k])) err('d-time', 'devices:' + d.id, k + ' unparsable');
  const mm = /(\d{1,2}) ([A-Z][a-z]{2}) (\d{4})/.exec(d.sub || '');
  if (mm && d.now) {
    const mi = MONTHS.findIndex(x => x.startsWith(mm[2]));
    const iso = mm[3] + '-' + String(mi + 1).padStart(2, '0') + '-' + mm[1].padStart(2, '0');
    if (d.now.slice(0, 10) !== iso) err('d-time', 'devices:' + d.id, 'sub says ' + mm[0] + ' but now is ' + d.now);
    const tm = /(\d{2}:\d{2})/.exec(d.sub);
    if (tm && d.now.slice(11) !== tm[1]) err('d-time', 'devices:' + d.id, 'sub says ' + tm[1] + ' but now is ' + d.now);
  }
}
{ // the opening brief: "Wednesday 11 February 2026, 2:14 p.m." vs caseStart
  const m = S.meta.main, first = (m.brief || [])[0];
  const mt = first && /(\d{1,2}):(\d{2}) ([ap])\.m\./.exec(first.x);
  if (mt) { let h = +mt[1] % 12 + (mt[3] === 'p' ? 12 : 0); const hm = String(h).padStart(2, '0') + ':' + mt[2]; if (m.caseStart.slice(11) !== hm) err('d-time', 'meta:main.brief[0]', 'brief says ' + hm + ' but caseStart is ' + m.caseStart); }
}

/* ---------- (a) messages in time order inside each conversation ---------- */
// Deliberate exception: a message flagged draft:true is an unsent keyboard-cache draft kept out of the thread view.
for (const c of recs('convs')) {
  let prev = null;
  for (const m of c.msgs) {
    if (!m.t || !ISO.test(m.t)) continue;
    if (m.draft) continue;
    if (prev && m.t < prev.t) err('a-order', msgRef(c, m), 'is at ' + m.t + ', earlier than the previous message ' + prev.id + ' at ' + prev.t);
    prev = m;
  }
}
// things a message points at must exist before it
const msgById = {};
for (const c of recs('convs')) { msgById[c.id] = {}; for (const m of c.msgs) msgById[c.id][m.id] = m; }
for (const c of recs('convs')) for (const m of c.msgs) {
  if (m.re) { const o = msgById[c.id][m.re]; if (!o) err('a-order', msgRef(c, m), 're=' + m.re + ' not found'); else if (o.t > m.t) err('a-order', msgRef(c, m), 'replies to ' + m.re + ' which is later (' + o.t + ')'); }
  if (m.post) { const p = S.posts[m.post]; if (!p) err('a-order', msgRef(c, m), 'shares missing post ' + m.post); else if (p.t > m.t) err('a-order', msgRef(c, m), 'shares post ' + p.id + ' (' + p.t + ') before it was posted'); }
  if (m.img && S.photos[m.img]) { const p = S.photos[m.img]; if (p.t && p.t > m.t) err('a-order', msgRef(c, m), 'sends photo ' + p.id + ' dated ' + p.t + ', later than the message (' + m.t + ')'); }
  if (m.aud && S.audio[m.aud] && S.audio[m.aud].t > m.t) warn('a-order', msgRef(c, m), 'sends audio ' + m.aud + ' dated ' + S.audio[m.aud].t + ' after the message');
}
for (const p of recs('posts')) {
  for (const cm of p.cmts || []) if (cm.t && p.t && cm.t < p.t) err('a-order', 'posts:' + p.id, 'comment at ' + cm.t + ' is before the post (' + p.t + ')');
  if (p.replyTo && S.posts[p.replyTo] && S.posts[p.replyTo].t > p.t) err('a-order', 'posts:' + p.id, 'is a reply to ' + p.replyTo + ' which is later');
  if (p.quote && S.posts[p.quote] && S.posts[p.quote].t > p.t) err('a-order', 'posts:' + p.id, 'quotes ' + p.quote + ' which is later');
}
for (const k of recs('calls')) if (k.vm && S.audio[k.vm] && S.audio[k.vm].t < k.t) err('a-order', 'calls:' + k.id, 'voicemail ' + k.vm + ' is dated before the call');

/* calls on one phone must not overlap each other, and the phone's owner does not text during one of their own calls (answered calls only).
   Texting mid-call is possible on a real phone, so if the author wants it somewhere, list the message here: */
const TEXT_DURING_CALL_OK = new Set([]); /* 'conv:msg' */
{
  const byDev = {};
  for (const k of recs('calls')) if (k.dur && k.dir !== 'missed') (byDev[k.device] = byDev[k.device] || []).push({ k, s: msOf(k.t), e: msOf(k.t) + k.dur * 1000 });
  for (const [dev, list] of Object.entries(byDev)) {
    list.sort((a, b) => a.s - b.s);
    let run = null; /* the call ending last so far (max-end sweep, so nested calls are caught too) */
    for (const x of list) {
      if (run && x.s < run.e) err('a-order', 'calls:' + x.k.id, 'starts at ' + x.k.t + ' while calls:' + run.k.id + ' (' + run.k.t + ', ' + run.k.dur + ' s) is still running on ' + dev);
      if (!run || x.e > run.e) run = x;
    }
    const owner = S.devices[dev] && S.devices[dev].owner;
    if (!owner) continue;
    for (const c of recs('convs')) {
      if (!hasDev(c.devices, dev)) continue;
      for (const m of c.msgs) {
        if (m.f !== owner || m.draft || TEXT_DURING_CALL_OK.has(c.id + ':' + m.id)) continue;
        const ms = msOf(m.t);
        for (const x of list) if (ms >= x.s && ms < x.e) err('a-order', msgRef(c, m), owner + ' texts at ' + m.t + ' during the call calls:' + x.k.id + ' (' + x.k.t + ', ' + x.k.dur + ' s)');
      }
    }
  }
}

/* ---------- (b) weekdays next to explicit dates ---------- */
const MON = '(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\\.?';
const WD = '(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|Mon|Tues?|Wed|Thu|Thurs|Fri|Sat|Sun)\\b\\.?';
const monthIndex = s => MONTHS.findIndex(x => x.toLowerCase().startsWith(s.slice(0, 3).toLowerCase())) + 1;
const wdIndex = s => WEEKDAYS.findIndex(x => x.toLowerCase().startsWith(s.slice(0, 3).toLowerCase()));
const DATE_PATTERNS = [
  { re: new RegExp('\\b' + WD + ',?\\s+(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)?(?:\\s+of)?\\s+' + MON + '(?:,?\\s+(\\d{4}))?', 'g'), f: m => ({ wd: m[1], d: +m[2], mo: monthIndex(m[3]), y: m[4] && +m[4] }) },
  { re: new RegExp('\\b' + WD + ',?\\s+' + MON + '\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,?\\s+(\\d{4}))?', 'g'), f: m => ({ wd: m[1], mo: monthIndex(m[2]), d: +m[3], y: m[4] && +m[4] }) },
  { re: new RegExp('\\b' + WD + ',?\\s+\\(?(\\d{4})-(\\d{2})-(\\d{2})', 'g'), f: m => ({ wd: m[1], y: +m[2], mo: +m[3], d: +m[4] }) },
  { re: new RegExp('(\\d{4})-(\\d{2})-(\\d{2})\\)?,?\\s+\\(?' + WD, 'g'), f: m => ({ wd: m[4], y: +m[1], mo: +m[2], d: +m[3] }) },
  { re: new RegExp('\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+' + MON + '(?:,?\\s+(\\d{4}))?\\s*[,(]\\s*' + WD, 'g'), f: m => ({ wd: m[4], d: +m[1], mo: monthIndex(m[2]), y: m[3] && +m[3] }) },
  { re: new RegExp('\\b' + MON + '\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(\\d{4}))?\\s*[,(]\\s*' + WD, 'g'), f: m => ({ wd: m[4], mo: monthIndex(m[1]), d: +m[2], y: m[3] && +m[3] }) }
];
let weekdayChecks = 0;
function checkText(text, where, ctxYear) {
  const seen = new Set();
  for (const P of DATE_PATTERNS) {
    P.re.lastIndex = 0; let m;
    while ((m = P.re.exec(text))) {
      const x = P.f(m); const key = m.index + ':' + x.mo + ':' + x.d;
      if (seen.has(key)) continue; seen.add(key);
      if (!x.mo) continue;
      weekdayChecks++;
      const want = wdIndex(x.wd);
      const years = x.y ? [x.y] : [ctxYear, ctxYear - 1, ctxYear + 1];
      const snippet = m[0].replace(/\s+/g, ' ');
      if (!validDate(years[0], x.mo, x.d)) { err('b-weekday', where, '"' + snippet + '" is not a real date'); continue; }
      if (weekday(years[0], x.mo, x.d) === want) continue;
      const alt = [2025, 2026].filter(y => y !== years[0] && validDate(y, x.mo, x.d) && weekday(y, x.mo, x.d) === want);
      const real = WEEKDAYS[weekday(years[0], x.mo, x.d)];
      if (x.y) err('b-weekday', where, '"' + snippet + '": ' + x.d + ' ' + MONTHS[x.mo - 1] + ' ' + x.y + ' is a ' + real);
      else if (alt.length) warn('b-weekday', where, '"' + snippet + '": in ' + years[0] + ' that date is a ' + real + ' (it matches ' + alt.join('/') + ')');
      else err('b-weekday', where, '"' + snippet + '": ' + x.d + ' ' + MONTHS[x.mo - 1] + ' ' + years[0] + ' is a ' + real);
    }
  }
}
function recYear(r, fallback) {
  const t = r.t || r.start || (r.msgs && r.msgs[0] && r.msgs[0].t) || '';
  return +(t.slice(0, 4)) || fallback;
}
function walkText(o, where, year) {
  if (typeof o === 'string') { if (o.length > 5) checkText(o, where, year); }
  else if (Array.isArray(o)) o.forEach((x, i) => walkText(x, where + '[' + i + ']', year));
  else if (o && typeof o === 'object') for (const k in o) walkText(o[k], where + '.' + k, o.t && ISO.test(o.t) && k !== 't' ? +o.t.slice(0, 4) : year);
}
for (const t of Object.keys(S)) { if (t === 'bible') continue; for (const r of recs(t)) walkText(r, t + ':' + r.id, recYear(r, 2026)); }
walkText(S.meta, 'meta', 2026);
for (const r of recs('bible')) checkText(r.body || '', 'bible:' + r.id, 2026);
// the engine's own date strings: weekday of every device clock is not printed, but the brief names one
{ const first = (S.meta.main.brief || [])[0]; if (first) checkText(first.x, 'meta:main.brief[0]', 2026); }

/* ---------- (c) ages and birthdays ---------- */
const REF = '2026-02-11';          // the case day
const DEATH_2025 = '2025-02-15';   // Sehyun
const ageOn = (born, on) => { const [by, bm, bd] = born.split('-').map(Number), [y, m, d] = on.split('-').map(Number); return y - by - ((m < bm || (m === bm && d < bd)) ? 1 : 0); };
const chars = {};
for (const c of recs('characters')) {
  const m = /^(\d+)(?: \(d\. (\d{4})\))?$/.exec(String(c.age || ''));
  chars[c.id] = { c, age: m ? +m[1] : null, diedYear: m && m[2] ? +m[2] : null };
}
const bdays = {}; // char -> [{contact, month, day, year}]
for (const k of recs('contacts')) {
  if (!k.birthday) continue;
  const m = new RegExp('^' + MON + '\\s+(\\d{1,2})(?:,\\s*(\\d{4}))?$').exec(k.birthday);
  if (!m) { err('c-age', 'contacts:' + k.id, 'unreadable birthday "' + k.birthday + '"'); continue; }
  const b = { id: k.id, mo: monthIndex(m[1]), d: +m[2], y: m[3] ? +m[3] : null };
  if (!validDate(b.y || 2000, b.mo, b.d)) err('c-age', 'contacts:' + k.id, 'impossible birthday ' + k.birthday);
  (bdays[k.char] = bdays[k.char] || []).push(b);
}
for (const [ch, list] of Object.entries(bdays)) {
  const base = list[0];
  for (const b of list) {
    if (b.mo !== base.mo || b.d !== base.d || (b.y && base.y && b.y !== base.y)) err('c-age', 'contacts:' + b.id, ch + ' has two different birthdays (' + base.id + ' vs ' + b.id + ')');
  }
  const full = list.find(b => b.y);
  const info = chars[ch];
  if (!info || info.age == null) continue;
  const ref = info.diedYear ? DEATH_2025 : REF;
  if (full) {
    const born = full.y + '-' + String(full.mo).padStart(2, '0') + '-' + String(full.d).padStart(2, '0');
    const a = ageOn(born, ref);
    if (a !== info.age) err('c-age', 'characters:' + ch, 'age ' + info.age + ' but born ' + born + ' makes ' + a + ' on ' + ref);
  }
}
// registry certificate rows: **Name** | D Mon YYYY
for (const d of recs('docs')) {
  const re = new RegExp('\\*\\*([A-Z][A-Za-z ]+?)\\*\\*\\s*\\|\\s*(\\d{1,2}) ' + MON + ' (\\d{4})', 'g'); let m;
  while ((m = re.exec(d.body || ''))) {
    const last = m[1].split(' ').pop();
    const who = recs('characters').find(c => c.name && c.name.endsWith(last) && !['hmom', 'tmom'].includes(c.id) && (c.name.split(' ')[1] === last || c.name.split(' ')[0] === m[1].split(' ')[0] && m[1].split(' ')[1] === c.name.split(' ')[1]));
    const born = m[4] + '-' + String(monthIndex(m[3])).padStart(2, '0') + '-' + m[2].padStart(2, '0');
    const target = recs('characters').find(c => c.name === m[1]) || (who && who);
    if (!target) { warn('c-age', 'docs:' + d.id, 'cannot match "' + m[1] + '" to a character for birth date ' + born); continue; }
    const info = chars[target.id];
    if (info && info.age != null) {
      const ref = info.diedYear ? DEATH_2025 : REF, a = ageOn(born, ref);
      if (a !== info.age) err('c-age', 'docs:' + d.id, m[1] + ' born ' + born + ' is ' + a + ' on ' + ref + ' but characters:' + target.id + ' says ' + info.age);
    }
    const bd = (bdays[target.id] || []).find(b => b.y);
    if (bd && (bd.y !== +m[4] || bd.mo !== monthIndex(m[3]) || bd.d !== +m[2])) err('c-age', 'docs:' + d.id, m[1] + ' birth date ' + born + ' differs from contacts:' + bd.id);
  }
}
// "Name, 17" in documents and posts against the character's age
const nameToChar = {};
for (const c of recs('characters')) if (chars[c.id].age != null) { nameToChar[c.name] = c; if (c.full) nameToChar[c.full] = c; }
const AGE_TEXT = new RegExp('(' + Object.keys(nameToChar).map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\**,\\s*(\\d{1,2})\\b(?!\\s*(?:' + MON + '|\\d))', 'g');
function walkAges(o, where, year) {
  if (typeof o === 'string') {
    AGE_TEXT.lastIndex = 0; let m;
    while ((m = AGE_TEXT.exec(o))) {
      const c = nameToChar[m[1]], a = chars[c.id].age, said = +m[2];
      // a 2025 text about a living character is allowed to be one year younger; flag only impossible values
      const ok = said === a || (year && year < 2026 && !chars[c.id].diedYear && said === a - 1) || (year && year < 2026 && chars[c.id].diedYear && said === a);
      if (!ok) err('c-age', where, '"' + m[0] + '" but characters:' + c.id + ' age is ' + chars[c.id].age);
    }
  } else if (Array.isArray(o)) o.forEach((x, i) => walkAges(x, where + '[' + i + ']', year));
  else if (o && typeof o === 'object') for (const k in o) walkAges(o[k], where + '.' + k, o.t && ISO.test(o.t) ? +o.t.slice(0, 4) : year);
}
for (const t of ['docs', 'notes', 'mails', 'web', 'posts', 'convs', 'timeline', 'interviews', 'poi', 'endings', 'photos']) for (const r of recs(t)) walkAges(r, t + ':' + r.id, recYear(r, 2026));
// the Jimin phone passcode is the little brother's birthday as YYMMDD, and the birthday-age line must match it
{
  const j = (bdays.jihyun || []).find(b => b.y), pass = S.devices.jimin && S.devices.jimin.passcode;
  if (j && pass) {
    const yymmdd = String(j.y).slice(2) + String(j.mo).padStart(2, '0') + String(j.d).padStart(2, '0');
    if (pass !== yymmdd) err('c-age', 'devices:jimin', 'passcode ' + pass + ' is not Jihyun\'s birthday as YYMMDD (' + yymmdd + ')');
    const turning = 2026 - j.y;
    for (const l of S.devices.jimin.lock || []) { const m = /gonna be (\d+)/.exec(l.x || ''); if (m && +m[1] !== turning) err('c-age', 'devices:jimin.lock', 'says "gonna be ' + m[1] + '" but Jihyun turns ' + turning + ' in 2026'); }
    for (const c of S.convs.c_jihyun ? [S.convs.c_jihyun] : []) for (const m of c.msgs) { const g = /gonna be (\d+)/.exec(m.x || ''); if (g && +g[1] !== turning) err('c-age', msgRef(c, m), 'says "gonna be ' + g[1] + '" but Jihyun turns ' + turning); }
    if (chars.jihyun && chars.jihyun.age !== turning - 1) err('c-age', 'characters:jihyun', 'age ' + chars.jihyun.age + ' but he turns ' + turning + ' on ' + j.mo + '/' + j.d + ' (after the case day, so he is ' + (turning - 1) + ')');
  }
}
// Jimin: Hoseok's birthday message dates the 17th birthday; the contact birthday must fall on that date
{
  const jb = (bdays.jimin || [])[0], msg = S.convs.c_jh && S.convs.c_jh.msgs.find(m => /17/.test(m.x || '') && /birthday/i.test((S.convs.c_jh.msgs[0].x || '')) && m.id === 'n2');
  if (jb && msg) {
    const md = msg.t.slice(5, 10), want = String(jb.mo).padStart(2, '0') + '-' + String(jb.d).padStart(2, '0');
    if (md !== want) err('c-age', 'convs:c_jh:n2', 'birthday message is on ' + md + ' but the contact birthday is ' + want);
    const born = (+msg.t.slice(0, 4) - 17) + '-' + want;
    if (chars.jimin && ageOn(born, REF) !== chars.jimin.age) err('c-age', 'characters:jimin', 'age ' + chars.jimin.age + ' disagrees with turning 17 on ' + msg.t.slice(0, 10));
  }
}
// Hoseok turns 18 on 18 Feb 2026 (after the case): flagged for the author, not an error
if ((bdays.hoseok || [])[0]) {
  const hb = bdays.hoseok[0], mmdd = String(hb.mo).padStart(2, '0') + '-' + String(hb.d).padStart(2, '0');
  const marked = recs('cal').some(e => hasDev(e.device, 'jimin') && /hoseok|hobi/i.test(e.title || '') && /birthday/i.test(e.title || '') && (e.start || '').slice(5, 10) === mmdd);
  if (!marked) warn('c-age', 'contacts:' + hb.id, 'Hoseok (17) has a birthday on 18 February; he turns 18 a week after the case day. Nothing in the story mentions it (informational).');
}
// Seokjin: age against "years on the force"
{ const sj = chars.seokjin, m = /(\d+) years on the force/.exec(sj && sj.c.role || ''); if (sj && m && sj.age - +m[1] < 20) warn('c-age', 'characters:seokjin', 'age ' + sj.age + ' with ' + m[1] + ' years on the force means he joined at ' + (sj.age - +m[1])); }

/* ---------- (e) device clocks, snapshots and the case clock ---------- */
const clockOf = (acts) => (acts || []).filter(a => a.clock).map(a => a.clock);
// all action lists with the condition that fires them
const sources = [];
for (const e of recs('events')) sources.push({ id: 'ev:' + e.id, when: e.when, acts: e.do || [], order: e.order });
for (const r of recs('requests')) sources.push({ id: 'req:' + r.id, when: r.req, acts: r.success || [] });
for (const d of recs('dialogues')) (d.opts || []).forEach((o, i) => sources.push({ id: 'dl:' + d.id + '.' + i, when: d.req, acts: o.then || [] }));
if (S.deduction && S.deduction.main) sources.push({ id: 'deduction:main', when: S.deduction.main.req, acts: S.deduction.main.success || [] });
// a clock action only moves the clock forward (core.js doAction: a.clock > caseNow); flag useless or backwards ones inside one list
for (const s of sources) {
  const cs = clockOf(s.acts);
  for (let i = 0; i < cs.length; i++) {
    if (!parseISO(cs[i])) err('d-time', s.id, 'clock action with bad time ' + cs[i]);
    if (i && cs[i] <= cs[i - 1]) err('e-clock', s.id, 'clock action ' + cs[i] + ' does not move past the previous one in the same list (' + cs[i - 1] + '); the engine ignores it');
  }
}
// flag -> source map, to resolve the case clock when a flag can first be true
const flagSource = {};
for (const s of sources) for (const a of s.acts) {
  for (const f of [].concat(a.flag || [])) (flagSource[f] = flagSource[f] || []).push(s);
  if (a.phase !== undefined) (flagSource['phase:' + a.phase] = flagSource['phase:' + a.phase] || []).push(s);
  if (a.ending) (flagSource['ending:' + a.ending] = flagSource['ending:' + a.ending] || []).push(s);
  if (a.device) (flagSource['dev:' + a.device] = flagSource['dev:' + a.device] || []).push(s);
}
const START = S.meta.main.caseStart, DRIFT_MIN = 240; // allowance for case work inside a stage (meta.main.clockStages); the reader's device never moves the clock
const recById = {}; for (const t of Object.keys(S)) for (const r of recs(t)) recById[r.id] = Object.assign({ _t: t }, r);
const liveDevs = new Set(recs('devices').filter(d => d.live).map(d => d.id));
const memo = new Map();
// floor(cond): earliest case-clock value (ignoring the minutes added by case work) at which the condition string can hold
function floorOf(cond, stack) {
  stack = stack || [];
  if (!cond || (Array.isArray(cond) && !cond.length)) return START;
  if (Array.isArray(cond)) return cond.map(c => floorOf(c, stack)).reduce((a, b) => a > b ? a : b, START);
  const alts = String(cond).split('|').map(x => x.trim()).filter(x => x && x[0] !== '!');
  if (!alts.length) return START;
  return alts.map(a => floorFlag(a, stack)).reduce((a, b) => a < b ? a : b);
}
function floorSource(s, stack) {
  const own = clockOf(s.acts).reduce((a, b) => a > b ? a : b, START);
  return own > floorOf(s.when, stack) ? own : floorOf(s.when, stack);
}
function floorFlag(f, stack) {
  if (memo.has(f)) return memo.get(f);
  if (stack.includes(f)) return START;           // a cycle is the solver's business (test/solve.js); do not guess here
  const st = stack.concat(f);
  let v = START;
  const m = /^(req|ev|view|heard|iv|in|dev|read|saved|seen|solved):(.+)$/.exec(f);
  if (m && (m[1] === 'req' || m[1] === 'ev')) {
    const src = sources.find(s => s.id === (m[1] === 'req' ? 'req:' : 'ev:') + m[2]);
    if (src) v = floorSource(src, st);
  } else if (m && (m[1] === 'in' || m[1] === 'dev')) {
    const srcs = flagSource['dev:' + m[2]] || [];
    v = srcs.length ? srcs.map(s => floorSource(s, st)).reduce((a, b) => a < b ? a : b) : START;
  } else if (m && ['view', 'heard', 'saved', 'seen', 'read'].includes(m[1])) {
    let id = m[2]; const parts = id.split(':');
    if (parts[0] === 'm') id = parts[1]; else if (parts[0] === 'mails' || parts[0] === 'notes' || parts[0] === 'photos' || parts[0] === 'docs' || parts[0] === 'posts' || parts[0] === 'cal' || parts[0] === 'web' || parts[0] === 'audio' || parts[0] === 'calls') id = parts[1];
    const r = recById[id];
    if (r && r._t !== 'convs') v = floorRec(r, st);
    else if (r) v = floorOf(r.req, st);
  } else if (flagSource[f]) {
    v = flagSource[f].map(s => floorSource(s, st)).reduce((a, b) => a < b ? a : b);
  }
  memo.set(f, v); return v;
}
function floorRec(r, stack) {
  const own = r.t || r.start || START;
  const live = hasDev(r.device, 'seokjin_work') || (r.devices || []).includes('seokjin_work');
  const reqF = floorOf(r.req, stack);
  return live && own > reqF ? own : reqF;
}
// device unlock: the phone image must not be newer than the case clock when it is handed over
for (const s of sources) for (const a of s.acts) if (a.device) {
  const d = S.devices[a.device]; if (!d || !d.now) continue;
  const at = floorSource(s, []);
  if (d.now > at) err('e-clock', 'devices:' + a.device, 'image time ' + d.now + ' is later than the case clock (' + at + ') when ' + s.id + ' hands it over');
}
// snapshots: nothing inside a non-live phone image may be newer than the moment it was taken
const lateByDevice = {};
function late(dev, ref, t, kind) { (lateByDevice[dev] = lateByDevice[dev] || []).push({ ref, t, kind }); }
for (const d of recs('devices')) {
  if (d.live || !d.now) continue;
  const nowD = d.now, soc = d.socialNow || d.now;
  for (const c of recs('convs')) {
    if (!hasDev(c.devices, d.id)) continue;
    for (const m of c.msgs) {
      if (m.draft || (m.hide && m.hide.includes(d.id))) continue;
      const lim = c.app && c.app !== 'messages' ? soc : nowD;
      if (m.t > lim) late(d.id, msgRef(c, m), m.t, 'message');
    }
  }
  for (const t of ['calls', 'audio', 'photos', 'notes', 'mails', 'docs']) for (const r of recs(t)) {
    if (!hasDev(r.device, d.id) || !r.t) continue;
    if (r.t > nowD) late(d.id, t + ':' + r.id, r.t, t);
  }
  for (const w of recs('web')) if (w.hist && w.hist[d.id] && w.hist[d.id] > nowD) late(d.id, 'web:' + w.id + '.hist', w.hist[d.id], 'history');
  for (const l of d.lock || []) if (l.t > nowD) late(d.id, 'devices:' + d.id + '.lock', l.t, 'lock screen');
}
const SNAPSHOT_STRICT = new Set(['hoseok', 'taehyung', 'sehyun', 'seokjin']); // photographed at a stated moment (backup / forensic image); namjoon is an epilogue phone
for (const [dev, list] of Object.entries(lateByDevice)) {
  const label = S.devices[dev].sub;
  for (const x of list) {
    const text = x.ref + ' is dated ' + x.t + ', after the image time ' + S.devices[dev].now + ' of "' + label + '"';
    if (SNAPSHOT_STRICT.has(dev) && x.kind !== 'lock screen') err('e-snapshot', dev, text);
    else warn('e-snapshot', dev, text);
  }
}
// lock-screen previews should be real items on the same phone at the same minute
for (const d of recs('devices')) for (const l of d.lock || []) {
  if (l.app === 'messages') {
    const norm = x => (x || '').replace(/[’']/g, "'");
    const same = recs('convs').filter(c => hasDev(c.devices, d.id)).flatMap(c => c.msgs.filter(m => m.t === l.t && !m.draft));
    if (same.length && !same.some(m => norm(m.x) === norm(l.x))) warn('e-lock', 'devices:' + d.id + '.lock', 'preview "' + l.x + '" (' + l.t + ') is not the text of the message(s) at that minute: "' + same.map(m => m.x).join('" / "') + '"');
    if (!same.length) warn('e-lock', 'devices:' + d.id + '.lock', 'preview "' + l.x + '" (' + l.t + ') matches no message on the phone');
  }
  if (l.app === 'phone') {
    const dur = /(\d+) min (\d+) sec/.exec(l.x || '');
    const vmails = recs('audio').filter(a => a.kind === 'voicemail' && a.device === d.id && a.t === l.t);
    if (dur && vmails[0]) { const secs = +dur[1] * 60 + +dur[2]; if (Math.abs(secs - vmails[0].dur) > 3) warn('e-lock', 'devices:' + d.id + '.lock', 'preview says ' + l.x + ' (' + secs + ' s) but audio:' + vmails[0].id + ' lasts ' + Math.round(vmails[0].dur) + ' s'); }
  }
}
// posts the player can never see: every social phone stops at its own clock
{
  const socialDevs = recs('devices').filter(d => (d.apps || []).some(a => a === 'glimpse' || a === 'chirp'));
  const horizon = socialDevs.map(d => d.socialNow || d.now).sort().pop();
  /* public posts can also be read later through Safari, on a news page that embeds them (pressEntries), without changing any phone snapshot */
  const pressed = new Set(recs('web').flatMap(w => w.pressEntries || []));
  const dead = recs('posts').filter(p => p.t && !socialDevs.some(d => p.t <= (d.socialNow || d.now)) && !pressed.has(p.id));
  if (dead.length) warn('e-unreachable', 'posts', dead.length + ' of ' + recs('posts').length + ' posts are dated after every social-app phone clock (latest ' + horizon + ') and are on no public news page, so nobody can see them: ' + dead.map(p => p.id).join(', '));
  for (const id of pressed) { const p = S.posts[id]; if (!p) err('e-unreachable', 'web pressEntries', 'missing post ' + id); else if (S.profiles[p.by] && S.profiles[p.by].private) err('e-unreachable', 'posts:' + id, 'is on a public news page but its profile is private'); }
  const deadC = recs('convs').filter(c => c.app && c.app !== 'messages').flatMap(c => c.msgs.filter(m => !socialDevs.some(d => (c.devices || []).includes(d.id) && m.t <= (d.socialNow || d.now))).map(m => msgRef(c, m)));
  if (deadC.length) warn('e-unreachable', 'convs', deadC.length + ' social-app messages are later than their phone\'s social clock: ' + deadC.join(', '));
}
// the live phone: records dated after the clock at which their conditions are met stay hidden until a later clock step
const stages = sources.flatMap(s => clockOf(s.acts).map(c => ({ clock: c, src: s.id }))).sort((a, b) => a.clock.localeCompare(b.clock));
const lastClock = stages.length ? stages[stages.length - 1].clock : START;
const liveGate = [];
function liveRecords() {
  const out = [];
  for (const t of ['calls', 'audio', 'photos', 'notes', 'mails', 'docs']) for (const r of recs(t)) if (liveDevs.has(r.device) && r.t) out.push({ ref: t + ':' + r.id, t: r.t, req: r.req });
  for (const c of recs('convs')) if ((c.devices || []).some(d => liveDevs.has(d))) for (const m of c.msgs) if (m.t && !m.draft) out.push({ ref: msgRef(c, m), t: m.t, req: [].concat(c.req || [], m.req || []) });
  for (const w of recs('web')) for (const d of liveDevs) if (w.hist && w.hist[d]) out.push({ ref: 'web:' + w.id + '.hist', t: w.hist[d], req: w.req });
  return out;
}
for (const r of liveRecords()) {
  const reqF = floorOf(r.req), reach = addMin(reqF, DRIFT_MIN);
  if (r.t > lastClock) { warn('e-live', r.ref, 'dated ' + r.t + ', after the last clock step ' + lastClock + ': it can never become visible on the work phone'); continue; }
  if (r.t > reach) {
    const by = stages.find(s => s.clock >= r.t);
    liveGate.push({ ref: r.ref, t: r.t, reqF, by });
  }
}
// informational: how many live-phone records wait for a later clock step (documented in docs/canon/TIMELINE.md)
const liveByStage = {};
for (const g of liveGate) { const k = g.by ? 'first clock step at or after the record time: ' + g.by.src + ' @ ' + g.by.clock : 'never'; (liveByStage[k] = liveByStage[k] || []).push(g.ref + ' (' + g.t + ')'); }

/* ---------- (f) the evidence the deduction needs predates the confrontation it triggers ---------- */
// Every record the reconstruction (deduction:main) and r_night require must be timestamped before the first confrontation clock step.
{
  const conf = clockOf((S.deduction && S.deduction.main && S.deduction.main.success) || [])[0];
  if (!conf) err('f-evidence', 'deduction:main', 'no confrontation clock step found in deduction:main.success');
  else {
    const need = new Map();       // record ref -> time
    const addRec = (ref, id) => {
      const r = recById[id]; if (!r) { err('f-evidence', ref, 'required record ' + id + ' not found'); return; }
      if (r._t === 'convs') for (const m of r.msgs) need.set(msgRef(r, m), m.t); else need.set(r._t + ':' + r.id, r.t || r.start);
    };
    // the fixed evidence set named in the author's decision (F-01) plus anything the gates of deduction:main and r_night name
    for (const id of ['d_guard2', 'd_parking', 'd_fullext', 'd_registry', 'd_cctv_2025', 'a_sj_parking', 'c_sms_nj_guard']) addRec('f-evidence', id);
    const seen = new Set(), walk = (cond) => {
      for (const tok of [].concat(cond || []).join('|').split(/[|,&]/).map(x => x.trim())) {
        const m = /^(view|heard|read|saved|seen):(.+)$/.exec(tok), q = /^req:(.+)$/.exec(tok);
        if (m) addRec('gate ' + tok, m[2].replace(/^(?:docs|audio|mails|notes|photos|web|calls):/, ''));
        else if (q && !seen.has(q[1])) { seen.add(q[1]); const r = S.requests[q[1]]; if (r) walk(r.req); }
      }
    };
    walk(S.deduction.main.req);
    for (const [ref, t] of need) if (t && t >= conf) err('f-evidence', ref, 'dated ' + t + ', not before the first confrontation clock step (' + conf + '); the player needs it to trigger the confrontation');
    console.log('Evidence-before-confrontation: ' + need.size + ' required records/messages checked against ' + conf);
  }
}

/* ---------- report ---------- */
const group = list => list.reduce((m, x) => ((m[x.check] = m[x.check] || []).push(x), m), {});
const checks = ['d-time', 'a-order', 'b-weekday', 'c-age', 'e-clock', 'e-snapshot', 'e-lock', 'e-live', 'e-unreachable', 'f-evidence'];
console.log('Chronology: ' + timeFields + ' timestamps parsed, ' + weekdayChecks + ' weekday+date pairs checked, ' + recs('convs').reduce((n, c) => n + c.msgs.length, 0) + ' messages ordered, ' + Object.keys(S.devices).length + ' device clocks compared.');
console.log('Case clock steps (forward only): start ' + START + ' ' + (stages.length ? '→ ' + stages.map(s => s.clock.slice(5, 16)).filter((x, i, a) => a.indexOf(x) === i).join(' → ') : ''));
const eg = group(errors), wg = group(warnings);
for (const k of checks) {
  const E = eg[k] || [], W = wg[k] || [];
  console.log('\n[' + k + '] ' + E.length + ' error(s), ' + W.length + ' warning(s)');
  for (const x of E) console.log('  ERROR   ' + x.where + ': ' + x.msg);
  (SHOW_ALL ? W : W.slice(0, 8)).forEach(x => console.log('  warning ' + x.where + ': ' + x.msg));
  if (!SHOW_ALL && W.length > 8) console.log('  ... ' + (W.length - 8) + ' more warning(s) (run with --all)');
}
if (Object.keys(liveByStage).length) {
  console.log('\n[info] live-phone records that stay hidden until a later clock step (not a failure):');
  for (const [k, v] of Object.entries(liveByStage)) console.log('  ' + k + ': ' + v.length + ' record(s)' + (SHOW_ALL ? ' → ' + v.join(', ') : ''));
}
if (errors.length) { console.error('\nChronology FAILED with ' + errors.length + ' error(s); ' + warnings.length + ' warning(s).'); process.exit(1); }
console.log('\nChronology OK (' + warnings.length + ' warning(s)).');
