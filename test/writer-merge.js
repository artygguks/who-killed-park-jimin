/* Writer publishing: fields changed on one side merge, real conflicts are kept and reported. */
'use strict';
const assert = require('node:assert/strict');
const { merge, same, closest, UNKNOWN } = require('../writer-merge.js');
const clone = x => structuredClone(x);

// Field order is not a change.
assert.ok(same({ a: 1, b: { c: 2, d: 3 } }, { b: { d: 3, c: 2 }, a: 1 }));
assert.ok(!same([1, 2], [2, 1]));

// Different fields, including nested ones, merge without asking.
const base = { id: 'p', x: 'caption', likes: 3, place: 'Seoul', meta: { fr: { a: 'un', b: 'deux' } } };
let mine = clone(base); mine.x = 'my caption'; mine.meta.fr.a = 'UN'; mine.meta.fr.new = 'neuf';
let theirs = clone(base); theirs.likes = 9; theirs.meta.fr.b = 'DEUX'; delete theirs.place;
let r = merge(base, mine, theirs);
assert.deepEqual(r.conflicts, []);
assert.deepEqual(r.publish, { id: 'p', x: 'my caption', likes: 9, meta: { fr: { a: 'UN', b: 'DEUX', new: 'neuf' } } });
assert.deepEqual(r.draft, r.publish);

// The same field changed twice: GitHub's stays published, mine stays a draft, the rest still merges.
theirs.x = 'their caption';
r = merge(base, mine, theirs);
assert.deepEqual(r.conflicts.map(c => c.path), ['x']);
assert.equal(r.publish.x, 'their caption'); assert.equal(r.draft.x, 'my caption'); assert.equal(r.base.x, 'caption');
assert.equal(r.publish.meta.fr.a, 'UN'); assert.equal(r.draft.likes, 9);
// Publishing the remaining draft again neither loses nor overwrites anything.
let again = merge(r.base, r.draft, r.publish);
assert.deepEqual(again.conflicts.map(c => c.path), ['x']); assert.ok(same(again.publish, r.publish));
// The author's choice settles it.
assert.equal(merge(r.base, r.draft, r.publish, () => 'mine').publish.x, 'my caption');
assert.equal(merge(r.base, r.draft, r.publish, () => 'theirs').publish.x, 'their caption');

// Messages are matched by id: an edit, an addition on each side and a deletion.
const chat = { msgs: [{ id: 'a', x: 'hi' }, { id: 'b', x: 'yo' }, { id: 'c', x: 'bye' }] };
mine = clone(chat); mine.msgs[0].x = 'hiii'; mine.msgs.splice(1, 0, { id: 'mine', x: 'new' });
theirs = clone(chat); theirs.msgs[0].t = '10:00'; theirs.msgs.push({ id: 'theirs', x: 'also new' }); theirs.msgs.splice(1, 1);
r = merge(chat, mine, theirs);
assert.deepEqual(r.conflicts, []);
assert.deepEqual(r.publish.msgs, [{ id: 'a', x: 'hiii', t: '10:00' }, { id: 'mine', x: 'new' }, { id: 'c', x: 'bye' }, { id: 'theirs', x: 'also new' }]);
// An edit against a deletion is a conflict, never a silent loss.
mine = clone(chat); mine.msgs[1].x = 'edited'; theirs = clone(chat); theirs.msgs.splice(1, 1);
r = merge(chat, mine, theirs);
assert.deepEqual(r.conflicts.map(c => c.path), ['msgs › b']); assert.equal(r.draft.msgs[1].x, 'edited'); assert.equal(r.publish.msgs.length, 2);
// Reordering on one side with an edit on the other.
mine = clone(chat); mine.msgs.reverse(); theirs = clone(chat); theirs.msgs[0].x = 'hello';
assert.deepEqual(merge(chat, mine, theirs).publish.msgs.map(m => m.x), ['bye', 'yo', 'hello']);

// Picture lists: different positions merge, the same position is one conflict for the whole list.
const post = { imgs: ['1', '2', '3'] };
assert.deepEqual(merge(post, { imgs: ['A', '2', '3'] }, { imgs: ['1', '2', 'C'] }).publish.imgs, ['A', '2', 'C']);
r = merge(post, { imgs: ['A', '2', '3'] }, { imgs: ['B', '2', 'C'] });
assert.equal(r.conflicts.length, 1); assert.deepEqual(r.publish.imgs, ['B', '2', 'C']); assert.deepEqual(r.draft.imgs, ['A', '2', '3']);
assert.equal(merge(post, { imgs: ['1', '2', '3', '4'] }, { imgs: ['1', '2'] }).conflicts.length, 1);

// Whole records: deleted here but changed on GitHub, and the reverse; new records.
assert.equal(merge({ x: 1 }, undefined, { x: 2 }).conflicts.length, 1);
assert.equal(merge({ x: 1 }, { x: 2 }, undefined).conflicts.length, 1);
assert.equal(merge({ x: 1 }, undefined, { x: 1 }).publish, undefined);
assert.deepEqual(merge(undefined, { x: 1 }, undefined).publish, { x: 1 });

// Unknown starting point: identical fields pass, every difference is asked about.
r = merge(UNKNOWN, { x: 'mine', y: 1, only: 1 }, { x: 'theirs', y: 1 });
assert.deepEqual(r.conflicts.map(c => c.path).sort(), ['only', 'x']); assert.equal(r.base, UNKNOWN);

// Old drafts: the starting point comes from the published history, and the oldest wins a tie.
const v1 = { x: 'one', y: 1, z: 'z' }, v2 = { x: 'one', y: 2, z: 'z' }, v3 = { x: 'three', y: 2, z: 'z' };
let draft = { x: 'one', y: 1, z: 'my z' };
assert.equal(closest(draft, [v1, v2, v3]), v1);
r = merge(closest(draft, [v1, v2, v3]), draft, v3, null, [v1, v2, v3]);
assert.deepEqual(r.conflicts, []); assert.deepEqual(r.publish, { x: 'three', y: 2, z: 'my z' });
assert.equal(closest({ x: 'one', y: 7, z: 'z' }, [v1, v2]), v1);
assert.equal(merge(v1, { x: 'one', y: 7, z: 'z' }, v3, null, [v1, v2, v3]).conflicts[0].path, 'y');
// A value that is only an older published one never replaces today's silently.
r = merge(v3, { x: 'one', y: 2, z: 'z' }, v3, null, [v1, v2, v3]);
assert.deepEqual(r.conflicts.map(c => c.path), ['x']); assert.equal(r.publish.x, 'three');
console.log('Writer merge passed: fields, lists, deletions, real conflicts, choices and old drafts.');
