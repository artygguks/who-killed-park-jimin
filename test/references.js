'use strict';
const fs = require('node:fs');
const path = require('node:path');
module.exports = function checkReferences(story, ROOT) {
  /* --- light reference checks --- */
  const errs = [];
  const has = (t, id) => story[t] && story[t][id];
  for (const id in story.convs) {
    const c = story.convs[id];
    (c.members || []).forEach(m => { if (!has('characters', m)) errs.push('conv ' + id + ' member ' + m); });
    (c.devices || []).forEach(d => { if (!has('devices', d)) errs.push('conv ' + id + ' device ' + d); });
    (c.msgs || []).forEach(m => {
      if (m.f !== 'sys' && !has('characters', m.f)) errs.push('conv ' + id + ' sender ' + m.f);
      if (m.img && !has('photos', m.img)) errs.push('conv ' + id + ' img ' + m.img);
      if (m.aud && !has('audio', m.aud)) errs.push('conv ' + id + ' aud ' + m.aud);
    });
  }
  for (const id in story.posts) (story.posts[id].imgs || []).forEach(p => { if (!has('photos', p)) errs.push('post ' + id + ' img ' + p); });
  for (const id in story.audio) (story.audio[id].lines || []).forEach(l => { if (!has('characters', l.who)) errs.push('audio ' + id + ' who ' + l.who); });
  function keyOk(k) {
    const p = k.split(':');
    if (p[0] === 'm') { const c = story.convs[p[1]]; return c && c.msgs.some(m => m.id === p[2]); }
    if (p[0] === 't') return true;
    return has(p[0], p.slice(1).join(':'));
  }
  for (const id in story.requests) (story.requests[id].groups || []).forEach(g => g.any.forEach(k => { if (!keyOk(k)) errs.push('request ' + id + ' key ' + k); }));
  (story.deduction.main.steps || []).forEach(s => (s.any || []).forEach(k => { if (!keyOk(k)) errs.push('deduction ' + s.id + ' key ' + k); }));
  for (const id in story.web) if (story.web[id].img && !has('photos', story.web[id].img)) errs.push('web img ' + id);
  for (const id in story.interviews || {}) {
    const iv = story.interviews[id];
    if (!has('characters', iv.who)) errs.push('interview ' + id + ' who ' + iv.who);
    if (iv.doc && !has('docs', iv.doc)) errs.push('interview ' + id + ' doc ' + iv.doc);
    const lines = [].concat(iv.intro || [], iv.outro || []);
    (iv.steps || []).forEach(st => {
      (st.qs || []).forEach(q => lines.push(...(q.a || [])));
      ['claim', 'ok', 'press', 'skip'].forEach(k => lines.push(...(st[k] || [])));
      (st.accept || []).forEach(k => { if (!keyOk(k)) errs.push('interview ' + id + ' key ' + k); });
    });
    lines.forEach(l => { if (l.w !== 'sys' && l.w !== 'me' && !has('characters', l.w)) errs.push('interview ' + id + ' speaker ' + l.w); });
  }
  for (const id in story.board || {}) {
    const b = story.board[id];
    if (b.type === 'pin' && !has('characters', b.char)) errs.push('board ' + id + ' char ' + b.char);
    if (b.type === 'link') ['a', 'b'].forEach(k => { if (!Object.values(story.board).some(p => p.type === 'pin' && p.char === b[k])) errs.push('board ' + id + ' no pin for ' + b[k]); });
    (b.accept || []).forEach(k => { if (!keyOk(k)) errs.push('board ' + id + ' key ' + k); });
  }

  for (const id in story.docs) (story.docs[id].imgs || []).forEach(p => { if (!has('photos', p)) errs.push('doc img ' + id + ' ' + p); });
  const mediaRefs = new Set();
  function collectMedia(value) {
    if (typeof value === 'string') {
      if (value.startsWith('media/')) mediaRefs.add(value);
    } else if (value && typeof value === 'object') {
      Object.values(value).forEach(collectMedia);
    }
  }
  collectMedia(story);
  for (const mediaPath of mediaRefs) {
    if (!fs.existsSync(path.join(ROOT, mediaPath))) errs.push('missing media file ' + mediaPath);
  }
  if (errs.length) throw new Error('Broken references\n' + errs.join('\n'));
  // Handles are display data: keep stable profile and evidence IDs intact.
  const handlesByApp = new Set();
  for (const p of Object.values(story.profiles)) {
    const format = p.app === 'chirp' ? /^[A-Za-z0-9_]{5,15}$/ : /^[A-Za-z0-9_](?:[A-Za-z0-9_.]{0,28}[A-Za-z0-9_])?$/;
    if (!format.test(p.handle) || p.handle.includes('..')) throw new Error('Invalid social handle '+p.id+': '+p.handle);
    const key=p.app+':'+p.handle.toLowerCase();
    if (handlesByApp.has(key)) throw new Error('Duplicate social handle '+key);
    handlesByApp.add(key);
  }
  for(const p of Object.values(story.rposts || {})) {
    for(const row of [p,...(p.comments || [])]) if(!/^[A-Za-z0-9_-]{3,20}$/.test(row.by)) throw new Error('Invalid Reddit username '+row.id);
  }
  for (const post of Object.values(story.posts)) {
    if (story.profiles[post.by]?.app !== post.app) throw new Error('Unknown or wrong-app author '+ post.id);
    for (const comment of post.cmts||[]) {
      if (story.profiles[comment.by]?.app !== post.app) throw new Error('Wrong-app comment '+post.id);
    }
    if (post.replyTo && story.posts[post.replyTo]?.app !== post.app) throw new Error('Invalid reply '+post.id);
  }
};
