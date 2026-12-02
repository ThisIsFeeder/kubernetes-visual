// Each lesson has the same number of steps in the scenes and in the texts (KM and EN), and all scenes build.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSite } from '../tools/load.mjs';

const w = loadSite(['data/scenes.js', 'i18n/labels.js', 'i18n/km.js', 'i18n/en.js']);
// Stub helpers: only the lessons' structure matters here, not the drawing.
const H = new Proxy({}, { get: () => () => [0, 0] });
const S = w.buildScenes(H);

test('scenes and texts have the same number of steps', () => {
  for (const id of w.LESSON_ORDER) for (const lang of ['km', 'en']) {
    const tx = w.TXT[lang].les[id];
    assert.ok(tx, `${lang}.les.${id}`);
    assert.equal(tx.steps.length, S[id].steps.length, `${lang}.${id}: steps`);
    assert.equal(w.TXT[lang].cap[id].length, S[id].steps.length, `${lang}.${id}: captions`);
  }
});

test('CKS module lessons have CKS exam hints in both languages', () => {
  for (const id of ['hardening', 'system', 'isolation', 'supply', 'runtime'])
    for (const lang of ['km', 'en']) assert.ok(w.TXT[lang].les[id].examS?.t?.length, `${lang}.${id}.examS`);
});

test('diagram labels live in i18n/labels.js, always loaded (ADR-003)', () => {
  const lab = loadSite(['i18n/labels.js']);
  for (const lang of ['km', 'en']) {
    assert.ok(Object.keys(lab.TXT[lang].lbl).length > 50, `${lang}: labels`);
    assert.deepEqual(Object.keys(lab.TXT[lang]), ['lbl'], `${lang}: labels.js only has labels`);
  }
});
