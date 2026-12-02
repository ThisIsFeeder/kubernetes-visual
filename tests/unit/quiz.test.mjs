// KCNA and KCSA mock exams: question structure, distribution by official weights and KM/EN parity.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadSite, ROOT } from '../tools/load.mjs';
import { build, FILE } from '../../scripts/gen-quiz-refs.mjs';

const { K8SQUIZ, K8SQUIZ_KM } = loadSite(['data/quiz/kcna.js', 'data/quiz/kcsa.js', 'data/quiz/kcna.km.js', 'data/quiz/kcsa.km.js']);
// Weights from the official curricula (cncf/curriculum, commit f5ab45e, 2026-11-28).
const OFFICIAL = {
  kcna: { fund: 44, orch: 28, deliv: 16, arch: 12 },
  kcsa: { over: 14, comp: 22, fund: 22, threat: 16, plat: 16, comply: 10 },
};
// How many questions each domain should have: largest remainder over the total.
const share = (w, n) => {
  const raw = Object.entries(w).map(([k, v]) => [k, v * n / 100]);
  const out = Object.fromEntries(raw.map(([k, v]) => [k, Math.floor(v)]));
  let left = n - Object.values(out).reduce((a, b) => a + b, 0);
  for (const [k] of raw.sort((a, b) => (b[1] % 1) - (a[1] % 1))) { if (!left) break; out[k]++; left--; }
  return out;
};

for (const id of ['kcna', 'kcsa']) {
  const Q = K8SQUIZ[id];
  test(`${id}: domains and weights equal to the official curriculum`, () => {
    assert.deepEqual(Object.fromEntries(Q.domains.map(d => [d.id, d.w])), OFFICIAL[id]);
  });
  test(`${id}: questions distributed by weight (largest remainder)`, () => {
    const got = {}; for (const q of Q.q) got[q.d] = (got[q.d] || 0) + 1;
    assert.deepEqual(got, share(OFFICIAL[id], Q.q.length));
  });
  test(`${id}: each question has complete EN and KM, 4 distinct options, a valid answer and an explanation`, () => {
    const ids = new Set();
    for (const q of Q.q) {
      assert.ok(!ids.has(q.id), `duplicate id ${q.id}`); ids.add(q.id);
      assert.ok(OFFICIAL[id][q.d] != null, `${q.id}: domain`);
      assert.ok(Number.isInteger(q.ok) && q.ok >= 0 && q.ok < 4, `${q.id}: ok`);
      assert.ok(q.ref === null || /^https:\/\/\S+$/.test(q.ref), `${q.id}: ref`);
      for (const l of ['en', 'km']) {
        const t = l === 'en' ? q.en : K8SQUIZ_KM[id].q[q.id];
        assert.ok(t, `${q.id}.${l}: missing`);
        assert.ok(t.q.length > (l === 'en' ? 15 : 8) && t.e.length > 40, `${q.id}.${l}: text`);
        assert.equal(t.o.length, 4, `${q.id}.${l}: 4 options`);
        assert.equal(new Set(t.o).size, 4, `${q.id}.${l}: distinct options`);
      }
    }
  });
  test(`${id}: the correct answer is not concentrated in one position`, () => {
    const pos = [0, 0, 0, 0]; Q.q.forEach(q => pos[q.ok]++);
    assert.ok(Math.max(...pos) - Math.min(...pos) <= 2, pos.join('/'));
  });
}

test(`${FILE} lists all question links (CI checks each one)`, () => {
  assert.equal(readFileSync(resolve(ROOT, FILE), 'utf8'), build());
});
