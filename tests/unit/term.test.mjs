// Unit tests for the simulated terminal (term.js), without a browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSite } from '../tools/load.mjs';

const { K8STERM, K8S_REF } = loadSite(['data/meta.js', 'js/term/lessons.js', 'js/term/files.js', 'js/term/engine.js']);

// Minimal scene: 3 nodes and pods placed on them (host = slab id).
const slab = (id, lb, st) => ({ t: 'slab', id, lb, st });
const pod = (id, lb, host, b, st) => ({ t: 'block', pod: 1, id, lb, host, b, st });
const hostOf = (e, slabs) => slabs.find(s => s.id === e.host);
const nodes = [slab('n0', 'node-1'), slab('n1', 'node-2'), slab('n2', 'node-3')];

function load(entities, { lesson = 'pods', step = 6, lang = 'en' } = {}) {
  return K8STERM._load({ lesson, step, lang, hostOf, sc: { e: [...nodes, ...entities] } });
}
const run = cmd => K8STERM._exec(cmd);

test('get pods lists pods with Deployment-style names and Running status', () => {
  load([pod('a0', 'api', 'n0'), pod('a1', 'api', 'n1'), pod('a2', 'api', 'n2')]);
  const out = run('kubectl get pods').txt.split('\n');
  assert.match(out[0], /^NAME\s+READY\s+STATUS\s+RESTARTS\s+AGE$/);
  assert.equal(out.length, 4);
  for (const l of out.slice(1)) assert.match(l, /^api-[a-z0-9]{9}-[a-z0-9]{5}\s+1\/1\s+Running\s+0\s/);
});

test('names are deterministic across loads', () => {
  load([pod('a0', 'api', 'n0')]);
  const a = run('kubectl get pods -o name').txt;
  load([pod('a0', 'api', 'n0')]);
  assert.equal(run('kubectl get pods -o name').txt, a);
});

test('alias k, short name po and -o wide show the node', () => {
  load([pod('a0', 'api', 'n1')]);
  const t = run('k get po -o wide').txt;
  assert.match(t, /NODE/);
  assert.match(t, /node-2/);
});

test('flags before the verb (kubectl -n kube-system get pods)', () => {
  load([]);
  assert.match(run('kubectl -n kube-system get pods').txt, /coredns-/);
});

test('CrashLoopBackOff comes from the diagram and shows up in describe', () => {
  load([pod('a0', 'api', 'n0', ['CrashLoopBackOff', 'bad'], 'dead')]);
  const name = run('kubectl get pods -o name').txt.replace('pod/', '');
  assert.match(run('kubectl get pods').txt, /CrashLoopBackOff/);
  assert.match(run(`kubectl describe pod ${name}`).txt, /Back-off restarting failed container/);
});

test('pipes: grep -v and head', () => {
  load([pod('a0', 'api', 'n0'), pod('b0', 'db', 'n1', ['ImagePullBackOff', 'bad'], 'pend')]);
  const t = run('kubectl get pods | grep -v Running').txt;
  assert.match(t, /ImagePullBackOff/);
  assert.doesNotMatch(t, /\bRunning\b/);
  assert.equal(run('kubectl get pods | head -1').txt.split('\n').length, 1);
});

test('a missing resource returns NotFound', () => {
  load([]);
  const r = run('kubectl get pod nao-existe');
  assert.equal(r.err, 1);
  assert.match(r.txt, /Error from server \(NotFound\): pods "nao-existe" not found/);
});

test('an unknown command says it is simulated', () => {
  load([]);
  const r = run('foo');
  assert.match(r.txt, /bash: foo: command not found/);
  assert.match(r.txt, /simulated/);
});

test('Secret: jsonpath + base64 -d reveals the value', () => {
  load([{ t: 'block', id: 'se', lb: 'Secret' }], { lesson: 'config', step: 4 });
  assert.equal(run("kubectl get secret db-cred -o jsonpath='{.data.password}' | base64 -d").txt, 's3nh4');
});

test('cat of a file is read-only (KM and EN)', () => {
  load([], { lang: 'km' });
  const km = run('cat deployment.yaml');
  assert.match(km.txt, /kind: Deployment/);
  assert.match(km.note, /សម្រាប់អានតែប៉ុណ្ណោះ/);
  load([], { lang: 'en' });
  assert.match(run('cat deployment.yaml').note, /Read-only/);
  assert.match(run('vim deployment.yaml').note, /read-only/);
});

test('dry-run generates Deployment YAML', () => {
  load([]);
  const t = run('kubectl create deployment web --image=nginx --replicas=2 --dry-run=client -o yaml').txt;
  assert.match(t, /kind: Deployment/);
  assert.match(t, /replicas: 2/);
});

test('EndpointSlice: lists the IPs of ready pods and filters by service-name', () => {
  load([{ t: 'block', id: 'sv', lb: 'Service', b: ['api'] }, pod('a0', 'api', 'n0'), pod('a1', 'api', 'n1', ['readiness: no', 'bad'])], { lesson: 'service', step: 4 });
  const t = run('kubectl get endpointslices -l kubernetes.io/service-name=api').txt.split('\n');
  assert.match(t[0], /^NAME\s+ADDRESSTYPE\s+PORTS\s+ENDPOINTS\s+AGE$/);
  assert.equal(t.length, 2);
  assert.match(t[1], /^api-[a-z0-9]{5}\s+IPv4\s+8080\s+10\.244\.\d+\.\d+\s/);
});

test('Service with no ready pods: ENDPOINTS <unset>', () => {
  load([{ t: 'block', id: 'sv', lb: 'Service', b: ['web'] }], { lesson: 'service', step: 4 });
  assert.match(run('kubectl get endpointslices').txt, /<unset>/);
});

test('get endpoints warns that the API has been deprecated since v1.33', () => {
  load([{ t: 'block', id: 'sv', lb: 'Service', b: ['api'] }]);
  assert.match(run('kubectl get endpoints').txt.split('\n')[0], /^Warning: v1 Endpoints is deprecated in v1\.33\+; use discovery\.k8s\.io\/v1 EndpointSlice$/);
});

test('simulated version comes from the reference version (data/meta.js)', () => {
  load([]);
  assert.match(run('kubectl version').txt, new RegExp('Server Version: ' + K8S_REF.patch.replace(/\./g, '\\.')));
  assert.match(run('kubectl get nodes').txt, new RegExp(K8S_REF.patch.replace(/\./g, '\\.')));
});
