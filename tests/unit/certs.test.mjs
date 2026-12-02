// Checks the certification data against the official CNCF curriculum (v1.37).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSite } from '../tools/load.mjs';

const { CERTS, CERTS_META, CERTTXT } = loadSite(['data/certs.js']);

// Weights and number of competencies per domain, as in the v1.37 PDFs for CKA, CKAD and CKS.
const OFFICIAL = {
  cka: { storage: [10, 3], trouble: [30, 5], work: [15, 5], arch: [25, 8], net: [20, 6] },
  ckad: { design: [20, 4], deploy: [20, 4], obs: [15, 5], env: [25, 8], net: [20, 3] },
  cks: { setup: [15, 5], harden: [15, 4], system: [10, 4], micro: [20, 4], supply: [20, 4], runtime: [20, 5] },
};

for (const exam of ['cka', 'ckad', 'cks']) {
  test(`${exam}: weights and competencies match the official curriculum`, () => {
    const c = CERTS[exam];
    assert.equal(c.weights.reduce((n, [, w]) => n + w, 0), 100);
    for (const [dom, w] of c.weights) {
      assert.ok(OFFICIAL[exam][dom], `unexpected domain: ${dom}`);
      assert.equal(w, OFFICIAL[exam][dom][0], `weight of ${dom}`);
      assert.equal(c.comp[dom].length, OFFICIAL[exam][dom][1], `competencies of ${dom}`);
    }
  });
  test(`${exam}: every competency has text in KM and EN`, () => {
    for (const lang of ['km', 'en']) for (const dom of Object.keys(CERTS[exam].comp))
      for (const [id] of CERTS[exam].comp[dom]) assert.ok(CERTTXT[lang][exam].c[id], `${lang}.${exam}.c.${id}`);
  });
}

test('curriculum source metadata is filled in', () => {
  assert.match(CERTS_META.files.cka, /^CKA_Curriculum_v\d+\.\d+\.pdf$/);
  assert.match(CERTS_META.checked, /^\d{4}-\d{2}-\d{2}$/);
});

test('uncovered competencies point to a planned lesson with a name in both languages', () => {
  for (const exam of ['cka', 'ckad', 'cks']) for (const dom of Object.keys(CERTS[exam].comp))
    for (const [id, , st, plan] of CERTS[exam].comp[dom]) if (st !== 'full') {
      assert.ok(plan, `${exam}.${id} no plan`);
      for (const lang of ['km', 'en']) assert.ok(CERTTXT[lang].plan[plan], `${lang}.plan.${plan}`);
    }
});

test('every lesson cited in the coverage maps exists in the course', () => {
  const { LESSON_ORDER } = loadSite(['data/scenes.js']);
  for (const exam of ['cka', 'ckad', 'cks']) for (const dom of Object.keys(CERTS[exam].comp))
    for (const [id, les] of CERTS[exam].comp[dom]) for (const l of les)
      assert.ok(LESSON_ORDER.includes(l), `${exam}.${id}: lesson ${l} does not exist`);
});

test('CKS: all 26 competencies are covered by lessons', () => {
  const all = Object.values(CERTS.cks.comp).flat();
  assert.equal(all.length, 26);
  assert.deepEqual(all.filter(([, les, st]) => st !== 'full' || !les.length).map(([id]) => id), []);
});

// Regression (report from 2026-11-28): in lessons with a hint for a single exam (cluster, nodefail, module 06),
// the tabs of the "On the exam" box were stuck on that exam.
test('CERTS_TAB: a tab click always wins; without a click, opens on the only exam with a hint', () => {
  const { CERTS_TAB } = loadSite(['data/certs.js']);
  const T = { t: ['x'] };
  assert.equal(CERTS_TAB({ cka: T }, 'ckad', false), 'cka', 'cluster/nodefail: opens on CKA');
  assert.equal(CERTS_TAB({ cka: T }, 'ckad', true), 'ckad', 'cluster/nodefail: clicking CKAD shows CKAD');
  assert.equal(CERTS_TAB({ cka: T }, 'cks', true), 'cks');
  assert.equal(CERTS_TAB({ cks: T }, 'cka', false), 'cks', 'module 06: opens on CKS');
  assert.equal(CERTS_TAB({ cks: T }, 'cka', true), 'cka', 'module 06: clicking CKA shows CKA (no hints)');
  assert.equal(CERTS_TAB({ cka: T, ckad: T }, 'cks', false), 'cks', 'several exams: respects the saved choice');
  assert.equal(CERTS_TAB({ cka: T, ckad: T, cks: T }, 'ckad', false), 'ckad');
  assert.equal(CERTS_TAB({}, 'cka', false), null, 'no hints: no box');
});

test('exam hints: module 06 has CKS; the review (review) has all three; KM and EN match', () => {
  const w = loadSite(['data/scenes.js', 'i18n/labels.js', 'i18n/km.js', 'i18n/en.js']);
  const S = w.buildScenes(new Proxy({}, { get: () => () => [0, 0] }));
  for (const id of w.LESSON_ORDER) {
    const has = l => ['exam', 'examD', 'examS'].filter(k => w.TXT[l].les[id][k]?.t?.length).join();
    assert.equal(has('km'), has('en'), `${id}: same exams in KM and EN`);
    if (S[id].mod === 5) assert.ok(w.TXT.km.les[id].examS?.t?.length, `${id}: CKS hint`);
  }
  for (const k of ['exam', 'examD', 'examS']) assert.ok(w.TXT.km.les.review[k]?.t?.length, `review.${k}`);
});
