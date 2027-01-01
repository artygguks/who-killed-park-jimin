'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.join(__dirname, '..');
const interviews = require('../content/interviews.json');
const flags = new Set();
const NS = {
  S: { iv: {}, savedOrder: [], evidenceUsed: {} }, M: { caseNo: 'QA' },
  apps: { evidence: { act: {}, render() {}, after() {} } },
  ui: { actions: {}, closeLayer() {}, rerender() {}, sound() {}, toast() {} },
  h: { nav: () => '', empty: () => '', av: () => '', portrait: () => '' },
  view: x => x, big: () => '', esc: x => String(x ?? ''), tr: x => x,
  char: name => ({ name }), ic: {}, save() {},
  rec: (table, id) => table === 'interviews' ? interviews[id] : null,
  okReal: () => true, list: () => Object.values(interviews),
  markEvidenceUsed(k, context) { (this.S.evidenceUsed[k] ||= {})[context] = true; },
  flag: key => flags.add(key), has: key => flags.has(key), itemInfo: key => ({ title: key })
};
// The supplement eligibility rule lives in core.js; load exactly that block so both sides share it.
const core = fs.readFileSync(path.join(root, 'src/core.js'), 'utf8');
new Function('NS', core.slice(core.indexOf('/* addendum-rule:start */'), core.indexOf('/* addendum-rule:end */')))(NS);
const src = fs.readFileSync(path.join(root, 'src/interact.js'), 'utf8');
new Function('window', 'document', 'setTimeout', src)({ NS }, { querySelector: () => null }, () => 0);
const E = NS.apps.evidence;
const render = id => E.render({ v: 'interview', id }, {});
// Yoongi's second opening question depends on the exhibit: his own message from the next morning has its own wording.
const act = (id, name, i) => {
  const s = NS.S.iv[id], c = s && s.confrontation;
  if (name === 'ivApproach' && id === 'iv_yoongi' && i === 1 && c && c.round === 0) i = 4;
  return E.act[name]({ dataset: { id, i: String(i) } });
};
const show = (id, k) => NS.ui.actions.ivShow({ dataset: { id, k } });
function open(iv) {
  flags.delete('iv:' + iv.id);
  delete NS.S.iv[iv.id];
  NS.S.savedOrder = [];
  render(iv.id);
  act(iv.id, 'ivNext');
  assert.equal(NS.S.iv[iv.id].s, 0, 'intake cannot be skipped');
  for (let i = 0; i < (iv.steps[0].min || 1); i++) act(iv.id, 'ivAsk', i);
  act(iv.id, 'ivNext');
  return NS.S.iv[iv.id];
}
function exhibit(iv, step) {
  NS.S.savedOrder = [];
  show(iv.id, step.accept[0]);
  assert(!NS.S.iv[iv.id].confrontation, 'an unsaved exhibit cannot be presented');
  NS.S.savedOrder = ['unrelated', step.accept[0]];
  show(iv.id, 'unrelated');
  assert(!NS.S.iv[iv.id].confrontation);
  show(iv.id, step.accept[0]);
  assert.equal(NS.S.iv[iv.id].confrontation.round, 0);
  assert(NS.S.evidenceUsed[step.accept[0]]['iv:'+iv.id+':'+step.id]);
  assert(!NS.S.iv[iv.id].broke[step.id]);
  assert(render(iv.id).includes('data-a="ivApproach"'));
}
for (const iv of Object.values(interviews)) {
  const id = iv.id, steps = iv.steps.filter(s => s.type === 'press');
  let s = open(iv);
  for (const step of steps) {
    exhibit(iv, step);
    act(id, 'ivApproach', 1);
    act(id, 'ivApproach', 1);
    assert(s.broke[step.id], id + ': focused question + precise clarification');
  }
  assert(s.done && flags.has('iv:' + id));
  const addendum = iv.addenda[0];
  NS.S.savedOrder = [addendum.sources[0][0]];
  act(id, 'ivAddendum', addendum.id);
  assert(!s.addenda[addendum.id], id + ': a single source is insufficient');
  NS.S.savedOrder.push(addendum.sources[1][0]);
  act(id, 'ivAddendum', addendum.id);
  assert(s.addenda[addendum.id]);
  const end = s.log.length;
  act(id, 'ivAddendum', addendum.id);
  assert.equal(s.log.length, end);

  s = open(iv);
  steps.forEach(() => act(id, 'ivSkip'));
  assert(s.done && !flags.has('iv:' + id));
  const oldLog = JSON.stringify(s.log);
  const last = steps.filter(x => !x.needs).pop();
  act(id, 'ivRevisit', iv.steps.indexOf(last));
  assert.equal(JSON.stringify(s.log.slice(0, JSON.parse(oldLog).length)), oldLog);
  exhibit(iv, last);
  act(id, 'ivApproach', 2);
  assert.equal(s.confrontation.round, 1);
  act(id, 'ivApproach', 1);
  if (['iv_yoongi', 'iv_kang'].includes(id)) {
    assert(s.broke[last.id], id + ': direct challenge is productive');
  } else {
    assert(!s.broke[last.id], id + ': same challenge meets resistance');
    if (['iv_jungkook', 'iv_mingyu'].includes(id)) assert(s.paused);
    else act(id, 'ivPause');
    assert(s.paused);
    const before = JSON.stringify(s);
    NS.S.iv = JSON.parse(JSON.stringify(NS.S.iv));
    s = NS.S.iv[id];
    render(id);
    assert.equal(JSON.stringify(s), before, 'restoring preserves even the interrupted challenge');
    act(id, 'ivApproach', 0);
    assert.equal(JSON.stringify(s), before);
    act(id, 'ivResume');
    act(id, 'ivApproach', 0);
    assert(s.broke[last.id]);
  }
  for (const step of steps.filter(x => x !== last)) {
    if (s.done) act(id, 'ivRevisit', iv.steps.indexOf(step));
    exhibit(iv, step);
    act(id, 'ivApproach', 3);
    assert(s.log.some(line => line.beat === 'silence'));
    act(id, 'ivApproach', 0);
    assert(s.broke[step.id]);
  }
  assert(s.done && flags.has('iv:' + id), id + ': deferred questions recover');
}
for (const id of ['iv_yoongi', 'iv_kang']) {
  const iv = interviews[id], s = open(iv), step = iv.steps[s.s];
  exhibit(iv, step);
  act(id, 'ivApproach', 0);
  act(id, 'ivApproach', 0);
  assert(!s.broke[step.id], id + ': sympathetic question alone does not establish a fact');
  act(id, 'ivApproach', 1);
  assert(s.broke[step.id]);
}
console.log('Verified seven witnesses, wrong and unsaved evidence, independent sources, hard and soft approaches, silence, pauses, reload and nonlinear recovery.');
