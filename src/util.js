
/* util.js — helpers shared by every module */
'use strict';
var NS = window.NS = window.NS || {};

NS.esc = function (s) {
  if (s === null || s === undefined) return '';
  return String(s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
};
var esc = NS.esc;

// Translate complete source strings before taking short previews for the phone UI.
NS.tr = value => value == null ? '' : String(value);
NS.excerpt = function (value, limit) {
  const source = String(value || '');
  let result = NS.tr(source);
  if (source === result && /[\n*|=#]/.test(source)) {
    result = source.split(/\n|\*\*|~~|==|\|/).map(part => NS.tr(part)).join(' ');
  }
  result = result.replace(/^[#* ]+|[#*]+/g, '').replace(/\s+/g, ' ').trim();
  return limit ? result.slice(0, limit) : result;
};

/* Safe URL: only data:, blob:, same-origin /_blob/ assets or https */
NS.safeUrl = function (u) {
  if (!u) return '';
  u = String(u);
  if (Object.prototype.hasOwnProperty.call(window.NS_EMBEDDED_MEDIA || {}, u)) return window.NS_EMBEDDED_MEDIA[u];
  if (/^media\/[a-z0-9_-]+\.(?:webp|mp3|jpe?g|png|mp4|m4a|webm|wav|ogg)$/i.test(u)) return window.NS_EMBEDDED_MEDIA?.[u] || u;
  if (/^data:image\//.test(u) || /^data:audio\//.test(u) || /^data:video\//.test(u) || /^blob:/.test(u) || /^\/_blob\//.test(u) || /^https:\/\//.test(u)) return u;
  return '';
};

/* Markdown-lite: escape first, then a few safe patterns */
NS.md = function (src) {
  var s = esc(NS.tr ? NS.tr(src || '') : (src || ''));
  var lines = s.split('\n');
  var out = [], inList = false, inTable = false;
  function closeList() { if (inList) { out.push('</ul>'); inList = false; } }
  function closeTable() { if (inTable) { out.push('</table></div>'); inTable = false; } }
  for (var i = 0; i < lines.length; i++) {
    var l = lines[i];
    if (/^\|/.test(l)) {
      closeList();
      if (/^\|[\s\-:|]+\|$/.test(l)) continue;
      var cells = l.replace(/^\||\|$/g, '').split('|');
      if (!inTable) { out.push('<div class="md-tw"><table class="md-t">'); inTable = true; out.push('<tr>' + cells.map(function (c) { return '<th>' + inl(c.trim()) + '</th>'; }).join('') + '</tr>'); }
      else out.push('<tr>' + cells.map(function (c) { return '<td>' + inl(c.trim()) + '</td>'; }).join('') + '</tr>');
      continue;
    } else closeTable();
    if (/^#{1,3} /.test(l)) { closeList(); var n = l.match(/^#+/)[0].length; out.push('<h' + (n + 1) + ' class="md-h">' + inl(l.replace(/^#+ /, '')) + '</h' + (n + 1) + '>'); continue; }
    if (/^(-|\*|•) /.test(l)) { if (!inList) { out.push('<ul class="md-ul">'); inList = true; } out.push('<li>' + inl(l.replace(/^(-|\*|•) /, '')) + '</li>'); continue; }
    if (/^\[ \] |^\[x\] /i.test(l)) { closeList(); var done = /^\[x\]/i.test(l); out.push('<div class="md-check' + (done ? ' on' : '') + '"><span class="md-box"></span>' + inl(l.slice(4)) + '</div>'); continue; }
    if (/^---+$/.test(l)) { closeList(); out.push('<hr class="md-hr">'); continue; }
    if (/^&gt; /.test(l)) { closeList(); out.push('<blockquote class="md-q">' + inl(l.slice(5)) + '</blockquote>'); continue; }
    closeList();
    if (l.trim() === '') out.push('<div class="md-sp"></div>');
    else out.push('<p class="md-p">' + inl(l) + '</p>');
  }
  closeList(); closeTable();
  return out.join('');
  function inl(t) {
    return t
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<i>$2</i>')
      .replace(/~~(.+?)~~/g, '<s>$1</s>')
      .replace(/\[\[REDACTED\]\]/g, '<span class="redact">████████</span>')
      .replace(/==(.+?)==/g, '<mark>$1</mark>');
  }
};

/* Dates — all story times are local KST strings "YYYY-MM-DDTHH:MM" */
var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
NS.MONTHS = MONTHS; NS.DAYS = DAYS;
NS.pd = function (t) {
  if (!t) return null;
  var m = String(t).match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/);
  if (!m) return null;
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)));
};
NS.iso = function (d) {
  function p(n) { return (n < 10 ? '0' : '') + n; }
  return d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate()) + 'T' + p(d.getUTCHours()) + ':' + p(d.getUTCMinutes());
};
NS.hm = function (t, h24) {
  var d = NS.pd(t); if (!d) return '';
  var h = d.getUTCHours(), m = d.getUTCMinutes();
  if (h24) return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  var ap = h >= 12 ? 'PM' : 'AM'; var hh = h % 12; if (hh === 0) hh = 12;
  return hh + ':' + (m < 10 ? '0' : '') + m + ' ' + ap;
};
NS.clockTxt = function (t) { var d = NS.pd(t); if (!d) return '9:41'; var h = d.getUTCHours() % 12; if (h === 0) h = 12; var m = d.getUTCMinutes(); return h + ':' + (m < 10 ? '0' : '') + m; };
NS.dayDiff = function (a, b) {
  var da = NS.pd(a), db = NS.pd(b); if (!da || !db) return 0;
  var x = Date.UTC(da.getUTCFullYear(), da.getUTCMonth(), da.getUTCDate());
  var y = Date.UTC(db.getUTCFullYear(), db.getUTCMonth(), db.getUTCDate());
  return Math.round((y - x) / 864e5);
};
NS.longDate = function (t) { var d = NS.pd(t); if (!d) return ''; return DAYS[d.getUTCDay()] + ', ' + MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate(); };
NS.fullDate = function (t) { var d = NS.pd(t); if (!d) return ''; return MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate() + ', ' + d.getUTCFullYear(); };
NS.shortDate = function (t) { var d = NS.pd(t); if (!d) return ''; return (d.getUTCMonth() + 1) + '/' + d.getUTCDate() + '/' + String(d.getUTCFullYear()).slice(2); };
/* Recovered phone data uses its original KST wall-clock date, not the cached
   app clock or the reader's real time. Keep the compact relative UI on live phones. */
NS.archivedDevice = function (id) { var d = NS.dev(id); return !!(d.now && !d.live); };
NS.archiveDate = function (t, withTime) {
  var d = NS.pd(t); if (!d) return '';
  var lang = NS.language ? NS.language() : 'en';
  var date = new Intl.DateTimeFormat(lang, {timeZone:'UTC', year:'numeric', month:'short', day:'numeric'}).format(d);
  return withTime ? date + ' · ' + new Intl.DateTimeFormat(lang, {timeZone:'UTC', hour:'numeric', minute:'2-digit'}).format(d) : date;
};
/* iOS-style relative label used in lists: time today, Yesterday, weekday this week, else date */
NS.rel = function (t, now, devId) {
  if (devId && NS.archivedDevice(devId)) return NS.archiveDate(t, false);
  var dd = NS.dayDiff(t, now);
  if (dd <= 0) return NS.hm(t);
  if (dd === 1) return 'Yesterday';
  var d = NS.pd(t);
  if (dd < 7) return DAYS[d.getUTCDay()];
  return NS.shortDate(t);
};
/* Separator label inside chats: "Today 9:41 PM", "Yesterday 9:41 PM", "Tue, Feb 10 at 9:41 PM" */
NS.chatStamp = function (t, now, devId) {
  if (devId && NS.archivedDevice(devId)) return '<span data-verbatim>' + NS.archiveDate(t, true) + '</span>';
  var dd = NS.dayDiff(t, now), d = NS.pd(t);
  if (dd <= 0) return '<b>Today</b> ' + NS.hm(t);
  if (dd === 1) return '<b>Yesterday</b> ' + NS.hm(t);
  if (dd < 7) return '<b>' + DAYS[d.getUTCDay()] + '</b> ' + NS.hm(t);
  return '<b>' + DAYS[d.getUTCDay()].slice(0, 3) + ', ' + MONTHS[d.getUTCMonth()].slice(0, 3) + ' ' + d.getUTCDate() + (NS.pd(now) && NS.pd(now).getUTCFullYear() !== d.getUTCFullYear() ? ', ' + d.getUTCFullYear() : '') + '</b> at ' + NS.hm(t);
};
NS.dur = function (s) { s = Math.max(0, Math.round(s || 0)); var m = Math.floor(s / 60), r = s % 60; return m + ':' + (r < 10 ? '0' : '') + r; };
NS.durLong = function (s) { s = Math.round(s || 0); if (s < 60) return s + ' sec'; var m = Math.floor(s / 60); var r = s % 60; return m + ' min' + (r ? ' ' + r + ' sec' : ''); };
NS.addMin = function (t, mins) { var d = NS.pd(t); if (!d) return t; return NS.iso(new Date(d.getTime() + mins * 60000)); };

/* seeded random */
NS.rng = function (seed) {
  var s = 0; seed = String(seed || 'x');
  for (var i = 0; i < seed.length; i++) s = (s * 31 + seed.charCodeAt(i)) % 2147483647;
  if (s <= 0) s += 2147483646;
  return function () { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; };
};
NS.hash = function (str) { var h = 0; str = String(str); for (var i = 0; i < str.length; i++) h = (h * 33 + str.charCodeAt(i)) | 0; return Math.abs(h); };
NS.uid = function (p) { return (p || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); };
NS.clone = function (o) { return o === undefined ? undefined : JSON.parse(JSON.stringify(o)); };
NS.norm = function (s) { return String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9가-힣 ]+/g, ' ').replace(/\s+/g, ' ').trim(); };
NS.$ = function (sel, root) { return (root || document).querySelector(sel); };
NS.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
NS.lsGet = function (k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } };
NS.lsSet = function (k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; } };
NS.lsDel = function (k) { try { window.localStorage.removeItem(k); } catch (e) { } };
NS.initials = function (name) {
  name = String(name || '?').replace(/[^\p{L}\p{N} ]/gu, '').trim();
  var parts = name.split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return (name.slice(0, 2) || '?').toUpperCase();
};

/* ---------- Icons (original line glyphs) ---------- */
NS.ic = {
  back: '<svg viewBox="0 0 12 21" width="12" height="21"><path d="M10.5 1.5 1.8 10.5l8.7 9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chev: '<svg viewBox="0 0 8 14" width="8" height="14"><path d="m1.5 1.5 5 5.5-5 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  search: '<svg viewBox="0 0 20 20" width="16" height="16"><circle cx="8.5" cy="8.5" r="6" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="m13 13 5 5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  compose: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 20h4l11-11-4-4L4 16z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="m14 6 4 4" stroke="currentColor" stroke-width="1.9"/></svg>',
  info: '<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 11v6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="7.6" r="1.3" fill="currentColor"/></svg>',
  plus: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 4v16M4 12h16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  close: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  play: '<svg viewBox="0 0 24 24" width="24" height="24"><path d="M7 4.5v15l13-7.5z" fill="currentColor"/></svg>',
  pause: '<svg viewBox="0 0 24 24" width="24" height="24"><rect x="6" y="4.5" width="4" height="15" rx="1.2" fill="currentColor"/><rect x="14" y="4.5" width="4" height="15" rx="1.2" fill="currentColor"/></svg>',
  back15: '<svg viewBox="0 0 24 24" width="24" height="24"><path d="M12 5a7.5 7.5 0 1 1-7.4 8.7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M12 2v6l-4-3z" fill="currentColor"/><text x="12" y="16.3" font-size="7" text-anchor="middle" fill="currentColor" font-family="system-ui" font-weight="700">15</text></svg>',
  fwd15: '<svg viewBox="0 0 24 24" width="24" height="24"><path d="M12 5a7.5 7.5 0 1 0 7.4 8.7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M12 2v6l4-3z" fill="currentColor"/><text x="12" y="16.3" font-size="7" text-anchor="middle" fill="currentColor" font-family="system-ui" font-weight="700">15</text></svg>',
  phone: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M6.6 3.5c.6-.6 1.6-.5 2.1.2l1.9 2.7c.4.6.4 1.4-.1 2l-1.1 1.2a12 12 0 0 0 5 5l1.2-1.1c.5-.5 1.4-.6 2-.1l2.7 1.9c.7.5.8 1.5.2 2.1l-1.4 1.4c-1 1-2.6 1.3-3.9.7A19 19 0 0 1 4.6 9.2c-.6-1.3-.3-2.9.7-3.9z" fill="currentColor"/></svg>',
  video: '<svg viewBox="0 0 24 24" width="22" height="22"><rect x="2.5" y="6.5" width="13" height="11" rx="2.5" fill="currentColor"/><path d="m16.5 10.5 5-3v9l-5-3z" fill="currentColor"/></svg>',
  mail: '<svg viewBox="0 0 24 24" width="22" height="22"><rect x="3" y="5.5" width="18" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m3.8 7 8.2 6 8.2-6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  star: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6L12 16.7 6.6 19.6l1.1-6L3.2 9.4l6.1-.8z" fill="currentColor"/></svg>',
  heart: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 20s-7.5-4.6-9-9.6C1.9 6.6 4.4 4 7.3 4c2 0 3.6 1.2 4.7 2.8C13.1 5.2 14.7 4 16.7 4c2.9 0 5.4 2.6 4.3 6.4-1.5 5-9 9.6-9 9.6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  heartFill: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 20s-7.5-4.6-9-9.6C1.9 6.6 4.4 4 7.3 4c2 0 3.6 1.2 4.7 2.8C13.1 5.2 14.7 4 16.7 4c2.9 0 5.4 2.6 4.3 6.4-1.5 5-9 9.6-9 9.6z" fill="currentColor"/></svg>',
  comment: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M20 11.5a8 8 0 0 1-11.6 7.1L4 20l1.4-4.1A8 8 0 1 1 20 11.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  share: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M21 3 3 10.5l7 2.5 2.5 7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="m10 13 4.5-4.5" stroke="currentColor" stroke-width="1.8"/></svg>',
  repost: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M5 9V7.5A2.5 2.5 0 0 1 7.5 5H18l-3-3M19 15v1.5a2.5 2.5 0 0 1-2.5 2.5H6l3 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bookmark: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M6 3.5h12v17l-6-4.2-6 4.2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  bookmarkFill: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M6 3.5h12v17l-6-4.2-6 4.2z" fill="currentColor"/></svg>',
  lock: '<svg viewBox="0 0 24 24" width="18" height="18"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  unlock: '<svg viewBox="0 0 24 24" width="18" height="18"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 10.5V7.8a4 4 0 0 1 7.6-1.7" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  trash: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M4.5 6.5h15M9.5 6.5V4.8c0-.7.6-1.3 1.3-1.3h2.4c.7 0 1.3.6 1.3 1.3v1.7M6.5 6.5l.9 12.2c.1 1 .9 1.8 1.9 1.8h5.4c1 0 1.8-.8 1.9-1.8l.9-12.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  folder: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M3 7.2c0-1 .8-1.7 1.7-1.7h4.5l2 2h8.1c1 0 1.7.8 1.7 1.7v8.6c0 1-.8 1.7-1.7 1.7H4.7c-1 0-1.7-.8-1.7-1.7z" fill="currentColor"/></svg>',
  doc: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M6.5 2.5h7.5l4.5 4.5v13a1.5 1.5 0 0 1-1.5 1.5h-10.5a1.5 1.5 0 0 1-1.5-1.5v-16a1.5 1.5 0 0 1 1.5-1.5z" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M14 2.5V7h4.5M8 12h8M8 15.5h8M8 9h3" stroke="currentColor" stroke-width="1.6"/></svg>',
  wave: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M3 12h1M6 8v8M9 5v14M12 9v6M15 6v12M18 9v6M21 11v2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
  person: '<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="8.5" r="4" fill="currentColor"/><path d="M4 20.5c.8-4 4-6.3 8-6.3s7.2 2.3 8 6.3z" fill="currentColor"/></svg>',
  photo: '<svg viewBox="0 0 24 24" width="22" height="22"><rect x="3" y="4.5" width="18" height="15" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m5 17 4.5-5 3.5 3.5 2.5-2.5L19 17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="15.5" cy="9" r="1.6" fill="currentColor"/></svg>',
  grid: '<svg viewBox="0 0 24 24" width="22" height="22"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  clock: '<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  pin: '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11z" fill="currentColor"/><circle cx="12" cy="10" r="2.4" fill="#fff"/></svg>',
  shield: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M12 2.8 4.5 5.6v6c0 4.6 3.1 8.2 7.5 9.6 4.4-1.4 7.5-5 7.5-9.6v-6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  link: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
  copy: '<svg viewBox="0 0 24 24" width="18" height="18"><rect x="8" y="8" width="12" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  reply: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M9.5 6 4 11.5 9.5 17M4.5 11.5H14a6 6 0 0 1 6 6V19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  edit: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M4 20h4l11-11-4-4L4 16z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>',
  flag: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M5 21V4m0 0h11l-2 4 2 4H5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  compare: '<svg viewBox="0 0 24 24" width="20" height="20"><rect x="3" y="4" width="7.5" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="13.5" y="4" width="7.5" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  devices: '<svg viewBox="0 0 24 24" width="20" height="20"><rect x="3" y="3.5" width="9" height="16" rx="2.2" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="12.5" y="6.5" width="8.5" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  bell: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2H4.5zM10 20.5a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  home: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 11 12 4l8 7v9h-5.5v-5.5h-5V20H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  sliders: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 7h10M18 7h2M4 17h2M10 17h10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="16" cy="7" r="2.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="8" cy="17" r="2.2" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  moon: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z" fill="currentColor"/></svg>',
  bellOff: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M6 16.5V11a6 6 0 0 1 9.5-4.9M18 10.5v6l1.5 2H8M10 20.5a2 2 0 0 0 4 0M4 3l17 17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  motion: '<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="3.2" fill="currentColor"/><path d="M4.5 12a7.5 7.5 0 0 1 7.5-7.5M19.5 12a7.5 7.5 0 0 1-7.5 7.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  sun: '<svg viewBox="0 0 24 24" width="20" height="20"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  speaker: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  cc: '<svg viewBox="0 0 24 24" width="20" height="20"><rect x="2.5" y="5" width="19" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10.5 10.2a2.3 2.3 0 1 0 0 3.6M17 10.2a2.3 2.3 0 1 0 0 3.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
  dots: '<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="5.5" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="18.5" cy="12" r="1.8" fill="currentColor"/></svg>',
  check: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="m5 12.5 4.5 4.5L19 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  send: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  globe: '<svg viewBox="0 0 24 24" width="20" height="20"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>',
  tabs: '<svg viewBox="0 0 24 24" width="22" height="22"><rect x="3.5" y="7.5" width="13" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7.5 7.5V5.8c0-1.3 1-2.3 2.3-2.3h8.4c1.3 0 2.3 1 2.3 2.3v8.4c0 1.3-1 2.3-2.3 2.3h-1.7" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  aa: '<svg viewBox="0 0 26 20" width="24" height="18"><text x="1" y="16" font-size="11" font-weight="700" fill="currentColor" font-family="system-ui">A</text><text x="9" y="16" font-size="16" font-weight="700" fill="currentColor" font-family="system-ui">A</text></svg>',
  hint: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2h5c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  people: '<svg viewBox="0 0 24 24" width="20" height="20"><circle cx="9" cy="8.5" r="3.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M2.8 19.5c.6-3.3 3.1-5.2 6.2-5.2s5.6 1.9 6.2 5.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17" cy="9" r="2.6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M17.5 14.3c2 .3 3.4 1.8 3.8 4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  timeline: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M6 3v18" stroke="currentColor" stroke-width="1.8"/><circle cx="6" cy="7" r="2" fill="currentColor"/><circle cx="6" cy="17" r="2" fill="currentColor"/><path d="M10 7h10M10 17h7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  inbox: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M3.5 13.5 6 5h12l2.5 8.5V19a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M3.5 13.5H8a4 4 0 0 0 8 0h4.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>'
};

