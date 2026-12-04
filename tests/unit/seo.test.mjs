// SEO and social-network preview (LinkedIn uses Open Graph).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { ROOT } from '../tools/load.mjs';

const html = readFileSync(resolve(ROOT, 'index.html'), 'utf8');
const meta = (attr, name) => html.match(new RegExp(`<meta ${attr}="${name}" content="([^"]+)"`))?.[1];

test('meta description, Open Graph and Twitter Card present', () => {
  assert.ok(meta('name', 'description')?.length > 50);
  for (const p of ['og:title', 'og:description', 'og:url', 'og:image', 'og:type']) assert.ok(meta('property', p), p);
  assert.equal(meta('name', 'twitter:card'), 'summary_large_image');
});

test('preview image exists and has the declared size (1200×630)', () => {
  const url = meta('property', 'og:image');
  const file = resolve(ROOT, url.replace(/^https:\/\/[^/]+\/kubernetes-visual\//, ''));
  assert.ok(existsSync(file), file);
  const b = readFileSync(file);
  assert.equal(b.readUInt32BE(16), 1200);
  assert.equal(b.readUInt32BE(20), 630);
  assert.ok(statSync(file).size < 5 * 1024 * 1024, 'LinkedIn accepts up to 5 MB');
});

test('JSON-LD is valid and of type Course', () => {
  const j = JSON.parse(html.match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/)[1]);
  assert.equal(j['@type'], 'Course');
  assert.equal(j.isAccessibleForFree, true);
});

test('robots.txt points to the sitemap, which is valid XML', () => {
  const robots = readFileSync(resolve(ROOT, 'robots.txt'), 'utf8');
  const url = robots.match(/Sitemap: (\S+)/)[1];
  assert.match(url, /sitemap\.xml$/);
  assert.match(readFileSync(resolve(ROOT, 'sitemap.xml'), 'utf8'), /<urlset[\s\S]*<loc>https:\/\/thisisfeeder\.github\.io\/kubernetes-visual\/<\/loc>/);
});

test('index.html loads only the language loader, not the two text files (ADR-003)', () => {
  const html = readFileSync(resolve(ROOT, 'index.html'), 'utf8');
  assert.ok(html.includes('src="i18n/labels.js'));  // the build tag (?v=...) follows the file name
  assert.ok(html.includes('src="js/boot.js'));
  assert.ok(!/src="i18n\/(pt|en)\.js"/.test(html));
});
