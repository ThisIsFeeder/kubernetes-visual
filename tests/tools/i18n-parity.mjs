// Checks KM × EN parity: same keys, same lessons, same steps and fields.
import { loadSite } from './load.mjs';

const w = loadSite(['i18n/labels.js', 'i18n/km.js', 'i18n/en.js']);
const pt = w.TXT.km, en = w.TXT.en;
const errors = [];
const keys = o => Object.keys(o || {}).sort();
const diff = (a, b) => a.filter(k => !b.includes(k));

for (const sec of ['ui', 'lbl', 'kinds', 'lv']) {
  const a = keys(pt[sec]), b = keys(en[sec]);
  diff(a, b).forEach(k => errors.push(`${sec}.${k}: missing in EN`));
  diff(b, a).forEach(k => errors.push(`${sec}.${k}: missing in KM`));
}
if ((pt.mods || []).length !== (en.mods || []).length) errors.push('mods: different count');

const lessons = [...new Set([...keys(pt.les), ...keys(en.les)])];
for (const id of lessons) {
  const a = pt.les[id], b = en.les[id];
  if (!a || !b) { errors.push(`les.${id}: missing in ${a ? 'EN' : 'KM'}`); continue; }
  if (a.steps.length !== b.steps.length) errors.push(`les.${id}: ${a.steps.length} steps in KM, ${b.steps.length} in EN`);
  if ((a.ml || []).length !== (b.ml || []).length) errors.push(`les.${id}.ml: different length`);
  if (!!a.exam !== !!b.exam) errors.push(`les.${id}.exam: in only one language`);
  for (const ex of ['exam', 'examD', 'examS']) if (a[ex] && b[ex] && (a[ex].t.length !== b[ex].t.length || (a[ex].c || []).length !== (b[ex].c || []).length)) errors.push(`les.${id}.${ex}: different items`);
  for (const ex of ['examD', 'examS']) if (!!a[ex] !== !!b[ex]) errors.push(`les.${id}.${ex}: in only one language`);
  a.steps.forEach((s, i) => {
    const t = b.steps[i]; if (!t) return;
    const fa = keys(s).filter(k => s[k] != null), fb = keys(t).filter(k => t[k] != null);
    if (fa.join() !== fb.join()) errors.push(`les.${id}[${i + 1}]: fields KM=${fa} EN=${fb}`);
    if ((s.p || []).length !== (t.p || []).length) errors.push(`les.${id}[${i + 1}].p: paragraphs ${s.p.length}×${t.p.length}`);
    if ((s.m || []).length !== (t.m || []).length) errors.push(`les.${id}[${i + 1}].m: different metrics`);
  });
  const ca = (pt.cap || {})[id], cb = (en.cap || {})[id];
  if ((ca || []).length !== (cb || []).length) errors.push(`cap.${id}: captions ${ca?.length}×${cb?.length}`);
}

const total = lessons.reduce((n, id) => n + (pt.les[id]?.steps.length || 0), 0);
if (errors.length) { console.error(`✗ KM/EN parity: ${errors.length} problem(s)\n  ` + errors.join('\n  ')); process.exit(1); }
console.log(`✓ KM/EN parity: ${lessons.length} lessons, ${total} steps in each language`);
