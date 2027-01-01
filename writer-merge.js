/* Writer only. Three-way merge of one story record, field by field.
   base   = the record this draft started from
   mine   = the draft
   theirs = the record on GitHub now
   A field changed on one side only is merged. A field changed differently on both sides is a
   conflict: it is reported, never guessed. No DOM and no network, so test/writer-merge.js can run it. */
(function (root) {
  'use strict';
  /* The draft was saved before the Writer recorded its starting point: every difference is a conflict. */
  var UNKNOWN = { unknown: true };
  function plain(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  /* Field order carries no meaning in a record, so it must never look like a change. */
  function canon(v) {
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    if (plain(v)) return '{' + Object.keys(v).filter(function (k) { return v[k] !== undefined; }).sort().map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}';
    return v === undefined ? 'undefined' : JSON.stringify(v);
  }
  function same(a, b) { return a === b || canon(a) === canon(b); }
  function own(o, k) { return plain(o) && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined; }
  function setOwn(o, k, v) { Object.defineProperty(o, k, { value: v, enumerable: true, configurable: true, writable: true }); }
  function ids(list) {
    if (!Array.isArray(list)) return null;
    var out = [], seen = new Set();
    for (var i = 0; i < list.length; i++) {
      var id = plain(list[i]) ? list[i].id : undefined;
      if (typeof id !== 'string' || seen.has(id)) return null;
      seen.add(id); out.push(id);
    }
    return out;
  }
  function byId(list, id) { return list.find(function (x) { return x && x.id === id; }); }
  function pathText(path) { return path.join(' › '); }

  /* One pass returns three records that differ only where there is a conflict:
     publish keeps GitHub's value, draft keeps mine, base keeps the original. */
  /* history (only when the starting point had to be worked out): the older published versions. A draft
     value that is simply an older published one may be out of date rather than an edit, so ask. */
  function merge(base, mine, theirs, resolve, history) {
    var conflicts = [];
    function outdated(path, v) {
      return !!history && history.some(function (record) {
        return record !== undefined && same(path.reduce(function (o, k) { return Array.isArray(o) ? byId(o, k) : own(o, k); }, record), v);
      });
    }
    function nested(b, m, t) { return plain(b) && plain(m) && plain(t) || !!(ids(b) && ids(m) && ids(t)); }
    function one(v) { return { publish: v, draft: v, base: v }; }
    function decide(path, b, m, t) {
      if (same(m, t)) return one(t);
      if (b !== UNKNOWN) {
        if (same(m, b)) return one(t);
        if (same(t, b) && !(history && nested(b, m, t))) return outdated(path, m) ? conflict(path, b, m, t) : one(m);
      }
      if (plain(m) && plain(t) && (b === UNKNOWN || b === undefined || plain(b))) return fields(path, b, m, t);
      if (Array.isArray(m) && Array.isArray(t) && Array.isArray(b)) {
        var r = list(path, b, m, t);
        if (r) return r;
      }
      return conflict(path, b, m, t);
    }
    function conflict(path, b, m, t) {
      var choice = resolve && resolve(pathText(path), t, m);
      if (choice === 'mine') return one(m);
      if (choice === 'theirs') return one(t);
      conflicts.push({ path: pathText(path), base: b === UNKNOWN ? undefined : b, baseKnown: b !== UNKNOWN, mine: m, theirs: t });
      return { publish: t, draft: m, base: b };
    }
    function fields(path, b, m, t) {
      var out = { publish: {}, draft: {}, base: {} };
      Array.from(new Set(Object.keys(t).concat(Object.keys(m)))).forEach(function (k) {
        var r = decide(path.concat(k), b === UNKNOWN ? UNKNOWN : own(b, k), own(m, k), own(t, k));
        ['publish', 'draft', 'base'].forEach(function (s) { if (r[s] !== undefined && r[s] !== UNKNOWN) setOwn(out[s], k, r[s]); });
      });
      if (b === UNKNOWN) out.base = UNKNOWN;
      return out;
    }
    function list(path, b, m, t) {
      var ib = ids(b), im = ids(m), it = ids(t);
      if (ib && im && it) return keyed(path, b, m, t, ib, im, it);
      /* Entries without ids can only be matched by position, and only while nobody added or removed one.
         If any entry clashes, the whole list is one conflict: half of each version would make no sense. */
      if (b.length !== m.length || b.length !== t.length) return null;
      var before = conflicts.length, rows = [];
      for (var i = 0; i < b.length; i++) {
        /* A moved entry and an edited one at the same position are not the same entry. */
        if (!same(m[i], b[i]) && !same(t[i], b[i]) && !same(m[i], t[i])) { conflicts.length = before; return null; }
        rows.push(same(m[i], b[i]) ? t[i] : m[i]);
      }
      return one(rows);
    }
    function keyed(path, b, m, t, ib, im, it) {
      function common(x, y) { return x.filter(function (id) { return y.indexOf(id) >= 0; }); }
      function keptOrder(x) { return same(common(x, ib), common(ib, x)); }
      var mineKept = keptOrder(im), theirsKept = keptOrder(it);
      if (!mineKept && !theirsKept && !same(common(im, it), common(it, im))) return null;
      /* Follow whichever side moved entries, then place the other side's new entries after the one they followed. */
      var lead = mineKept ? it : im, other = mineKept ? im : it, order = lead.slice();
      other.forEach(function (id, i) {
        if (order.indexOf(id) >= 0) return;
        var at = 0;
        for (var j = i - 1; j >= 0; j--) { var p = order.indexOf(other[j]); if (p >= 0) { at = p + 1; break; } }
        if (at === 0 && i > 0) at = order.length;
        order.splice(at, 0, id);
      });
      var out = { publish: [], draft: [], base: [] };
      order.forEach(function (id) {
        var r = decide(path.concat(id), byId(b, id), byId(m, id), byId(t, id));
        ['publish', 'draft', 'base'].forEach(function (s) { if (r[s] !== undefined) out[s].push(r[s]); });
      });
      return out;
    }
    var r = decide([], base, mine, theirs);
    r.conflicts = conflicts;
    return r;
  }

  function distance(a, b) {
    if (same(a, b)) return 0;
    if (plain(a) && plain(b)) return Array.from(new Set(Object.keys(a).concat(Object.keys(b)))).reduce(function (n, k) { return n + distance(own(a, k), own(b, k)); }, 0);
    var ia = ids(a), ib = ids(b);
    if (ia && ib) return Array.from(new Set(ia.concat(ib))).reduce(function (n, id) { return n + distance(byId(a, id), byId(b, id)); }, 0);
    return 1;
  }
  /* Work out which published version an old draft started from: the one it differs from least.
     versions runs from oldest to newest. On a tie the oldest wins, so a field that was later changed
     on GitHub shows up as a conflict instead of being overwritten. */
  function closest(draft, versions) {
    var best = UNKNOWN, least = Infinity;
    versions.forEach(function (v) {
      if (v === undefined) return;
      var d = distance(v, draft);
      if (d < least) { least = d; best = v; }
    });
    return best;
  }

  var api = { merge: merge, same: same, closest: closest, UNKNOWN: UNKNOWN };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.NS_WRITER_MERGE = api;
})(typeof window === 'undefined' ? globalThis : window);
