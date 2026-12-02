// Extracts the terminal's example YAMLs (js/term/files.js) into files, one per manifest,
// so kubeconform can validate them against the reference version's schema (ADR-006).
// Usage: node tests/tools/extract-manifests.mjs [output-dir]   (default: build/manifests)
//        node tests/tools/extract-manifests.mjs --k8s-version  → prints the reference version (e.g. 1.37.0)
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { loadSite, ROOT } from './load.mjs';

if (process.argv[2] === '--k8s-version') {
  console.log(loadSite(['data/meta.js']).K8S_REF.patch.replace(/^v/, ''));
  process.exit(0);
}
const out = resolve(ROOT, process.argv[2] || 'build/manifests');
const { FILES, FILEV } = loadSite(['js/term/files.js']).K8STERM_DATA;

const all = { base: FILES, ...FILEV };
rmSync(out, { recursive: true, force: true });
let n = 0;
for (const [group, files] of Object.entries(all)) {
  for (const [name, yaml] of Object.entries(files)) {
    if (!/^apiVersion:/m.test(yaml) || !/^kind:/m.test(yaml)) throw new Error(`${group}/${name}: missing apiVersion or kind`);
    const dir = join(out, group);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, name), yaml.endsWith('\n') ? yaml : yaml + '\n');
    n++;
  }
}
console.log(`✓ ${n} manifests extracted to ${out}`);
