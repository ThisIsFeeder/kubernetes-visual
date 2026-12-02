// Static pages per lesson (ADR-005): they exist, are up to date and have the right metadata.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { ROOT, loadSite } from '../tools/load.mjs';
import { build, BASE } from '../../scripts/gen-lesson-pages.mjs';

const files = build();
const { LESSON_ORDER } = loadSite(['data/scenes.js']);

test('pages and sitemap on disk match the generator (run node scripts/gen-lesson-pages.mjs)', () => {
  for (const [p, c] of Object.entries(files)) {
    assert.ok(existsSync(resolve(ROOT, p)), `missing ${p}`);
    assert.equal(readFileSync(resolve(ROOT, p), 'utf8'), c, `${p} out of date`);
  }
});

test('one page per lesson in each language, with canonical, hreflang, Open Graph and a link to the interactive lesson', () => {
  for (const id of LESSON_ORDER) for (const [lang, path, up] of [['km', `km/lesson/${id}/`, '../../../'], ['en', `en/lesson/${id}/`, '../../../']]) {
    const h = files[path + 'index.html'];
    assert.ok(h, `${lang} ${id}`);
    assert.ok(h.includes(`<link rel="canonical" href="${BASE}${path}">`), `${path} canonical`);
    assert.ok(h.includes('hreflang="km"') && h.includes('hreflang="en"') && h.includes('hreflang="x-default"'), `${path} hreflang`);
    assert.ok(/<meta property="og:title" content="[^"]+">/.test(h) && /<meta name="description" content="[^"]{30,}">/.test(h), `${path} meta`);
    assert.ok(h.includes(`href="${up}?lang=${lang}#${id}-1"`), `${path} interactive link`);
    JSON.parse(h.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
  }
});

test('sitemap lists the root and the 2 versions of each lesson', () => {
  const n = (files['sitemap.xml'].match(/<loc>/g) || []).length;
  assert.equal(n, 1 + LESSON_ORDER.length * 2);
});
