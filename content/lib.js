/* Authoring helpers: build the story database from compact sources. */
'use strict';
const T = ['meta', 'characters', 'devices', 'convs', 'calls', 'audio', 'photos', 'notes', 'mails', 'docs', 'web', 'cal', 'profiles', 'posts', 'contacts', 'requests', 'events', 'dialogues', 'hints', 'poi', 'timeline', 'deduction', 'endings', 'bible', 'interviews', 'board', 'playlists', 'listening', 'reddit', 'rposts'];
const story = {};
T.forEach(t => story[t] = {});

function put(table, id, rec) {
  if (!story[table]) throw new Error('bad table ' + table);
  if (story[table][id]) throw new Error('duplicate ' + table + '/' + id);
  rec.id = id;
  story[table][id] = rec;
  return rec;
}

/* chat DSL
   == 2026-02-10                 date header
   21:12 who: text ||opt=v;opt2  message (who = character id or "sys")
   options: id, img, aud, doc, link, tb=who:emoji,who:emoji, re=msgid, del=dev,dev, delReq=flag, delAt=iso, hide=dev, req=flag, draft, on=dev
   "\n" inside text becomes a newline. A line starting with "  " continues the previous message. */
function parseChat(convId, src) {
  const out = []; let date = null; let n = 0;
  src.split('\n').forEach(raw => {
    if (!raw.trim()) return;
    if (/^\s*==\s*/.test(raw)) { date = raw.replace(/^\s*==\s*/, '').trim(); return; }
    if (/^ {2}\S/.test(raw) && out.length && !/^\s*\d{1,2}:\d{2} /.test(raw)) { out[out.length - 1].x += '\n' + raw.trim(); return; }
    const m = raw.match(/^\s*(\d{1,2}:\d{2})\s+([a-z0-9_]+):\s?(.*)$/i);
    if (!m) throw new Error('chat ' + convId + ' bad line: ' + raw);
    let [, hm, who, rest] = m;
    let opts = {};
    const k = rest.lastIndexOf('||');
    if (k >= 0) { rest.slice(k + 2).split(';').forEach(p => { p = p.trim(); if (!p) return; const i = p.indexOf('='); if (i < 0) opts[p] = true; else opts[p.slice(0, i).trim()] = p.slice(i + 1).trim(); }); rest = rest.slice(0, k).trim(); }
    if (!date) throw new Error('chat ' + convId + ' needs a date header');
    const msg = { id: opts.id || ('n' + (++n)), f: who, t: date + 'T' + hm.padStart(5, '0'), x: rest.replace(/\\n/g, '\n') };
    if (opts.id) n++;
    ['img', 'aud', 'doc', 'link', 're', 'delReq', 'delAt', 'req', 'on'].forEach(o => { if (opts[o]) msg[o] = opts[o]; });
    if (opts.draft) msg.draft = true;
    if (opts.del) msg.del = opts.del.split(',');
    if (opts.hide) msg.hide = opts.hide.split(',');
    if (opts.tb) msg.tb = opts.tb.split(',').map(s => { const i = s.indexOf(':'); return [s.slice(0, i), s.slice(i + 1)]; });
    if (!msg.x) delete msg.x;
    out.push(msg);
  });
  return out;
}
function conv(id, rec, src) { rec.msgs = parseChat(id, src || ''); return put('convs', id, rec); }

/* audio transcript DSL: "0:04 who: line" */
function lines(src) {
  return src.split('\n').filter(l => l.trim()).map(l => {
    const m = l.match(/^\s*(\d+):(\d{2})\s+([a-z0-9_]+):\s?(.*)$/i);
    if (!m) throw new Error('audio bad line: ' + l);
    return { s: (+m[1]) * 60 + (+m[2]), who: m[3], x: m[4] };
  });
}
function audio(id, rec, src) { rec.lines = lines(src || ''); return put('audio', id, rec); }
function photo(id, rec) { return put('photos', id, rec); }
function note(id, rec) { return put('notes', id, rec); }
function mail(id, rec) { return put('mails', id, rec); }
function doc(id, rec) { return put('docs', id, rec); }
function web(id, rec) { return put('web', id, rec); }
function cal(id, rec) { return put('cal', id, rec); }
function call(id, rec) { return put('calls', id, rec); }
function contact(id, rec) { return put('contacts', id, rec); }
function post(id, rec) { return put('posts', id, rec); }
function profile(id, rec) { return put('profiles', id, rec); }

module.exports = { story, put, conv, audio, photo, note, mail, doc, web, cal, call, contact, post, profile, parseChat, lines };
