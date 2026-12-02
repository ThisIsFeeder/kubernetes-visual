// Simulation engine (ADR-004): clock, speed, pause, step by step and time travel.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSite } from '../tools/load.mjs';

const { K8SSIM } = loadSite(['js/sim/engine.js']);
// The engine runs in a separate vm context: normalize it to compare with objects from this context.
const P = v => JSON.parse(JSON.stringify(v));

// Small "node goes down" model with the timings used in the nodefail lesson (v1.37 defaults):
// Lease renewed every 10 s, node-monitor-grace-period of 50 s, 300 s toleration before eviction.
const nodeDown = () => K8SSIM.create({
  init: { node: 'Ready', lastBeat: 0, pods: ['api-a'], log: [] },
  until: 400,
  events: [
    { at: 0, id: 'node-off', apply: s => { s.off = true; } },
    { at: 50, id: 'not-ready', apply: s => { s.node = 'NotReady'; s.taint = 'unreachable:NoExecute'; } },
    { at: 350, id: 'evict', apply: s => { s.pods = []; s.replaced = ['api-b']; } },
  ],
  tick: (s, t) => { if (!s.off && t % 10 === 0) s.lastBeat = t; },
});

test('starts paused at t=0 with the initial state', () => {
  const g = nodeDown().get();
  assert.equal(g.t, 0); assert.equal(g.playing, false); assert.equal(g.state.node, 'Ready'); assert.deepEqual(P(g.log), []);
});

test('the clock only moves while playing, at the chosen speed', () => {
  const sim = nodeDown();
  sim.advance(5000); assert.equal(sim.get().t, 0, 'paused does not advance');
  sim.play(); sim.advance(5000); assert.equal(sim.get().t, 5);
  sim.setSpeed(10); sim.advance(5000); assert.equal(sim.get().t, 55);
  assert.equal(sim.get().state.node, 'NotReady');
  sim.setSpeed(0.5); sim.advance(4000); assert.equal(sim.get().t, 57);
});

test('fractions of real time accumulate (16 ms frames at 1×)', () => {
  const sim = nodeDown(); sim.play();
  for (let i = 0; i < 125; i++) sim.advance(16);   // 2.0 s
  assert.equal(sim.get().t, 2);
});

test('speed stays between 0.5× and 10×', () => {
  const sim = nodeDown();
  assert.equal(sim.setSpeed(100).speed, 10);
  assert.equal(sim.setSpeed(0.01).speed, 0.5);
});

test('events fire at the exact instant and stay in the history', () => {
  const sim = nodeDown();
  sim.seek(49); assert.equal(sim.get().state.node, 'Ready');
  sim.seek(50); assert.equal(sim.get().state.node, 'NotReady');
  assert.deepEqual(P(sim.get().log.map(e => [e.t, e.id])), [[1, 'node-off'], [50, 'not-ready']]);
  assert.equal(sim.nextEventAt(), 350);
});

test('going back in time reproduces exactly the same state (including in the middle of restore points)', () => {
  const sim = nodeDown(), seen = new Map();
  for (let t = 0; t <= 400; t++) { sim.seek(t); seen.set(t, sim.get()); }
  for (const t of [399, 350, 349, 123, 50, 49, 11, 10, 9, 1, 0]) {
    sim.seek(t);
    assert.deepEqual(sim.get().state, seen.get(t).state, `state at t=${t}`);
    assert.deepEqual(sim.get().log, seen.get(t).log, `history at t=${t}`);
  }
  sim.seek(200); sim.stepBack(); assert.deepEqual(sim.get().state, seen.get(199).state);
  sim.stepForward(); sim.stepForward(); assert.deepEqual(sim.get().state, seen.get(201).state);
});

test('step by step pauses the simulation', () => {
  const sim = nodeDown(); sim.play();
  assert.equal(sim.stepForward().playing, false);
  assert.equal(sim.get().t, 1);
  assert.equal(sim.stepBack().t, 0);
  assert.equal(sim.stepBack().t, 0, 'does not go before 0');
});

test('stops by itself at the end and does not pass the limit', () => {
  const sim = nodeDown(); sim.setSpeed(10); sim.play();
  sim.advance(60000);
  const g = sim.get();
  assert.equal(g.t, 400); assert.equal(g.done, true); assert.equal(g.playing, false);
  assert.deepEqual(P(g.state.replaced), ['api-b']);
  assert.equal(sim.play().playing, false, 'at the end, play does not start');
});

test('restart goes back to the initial state; the returned snapshot is immutable and does not affect the simulation', () => {
  const sim = nodeDown(); sim.seek(360);
  const g = sim.get();
  assert.throws(() => { g.state.node = 'x'; });
  assert.equal(sim.get().state.node, 'NotReady');
  assert.equal(sim.restart().state.node, 'Ready');
  assert.deepEqual(P(sim.get().log), []);
});

test('listeners receive each change and can unsubscribe', () => {
  const sim = nodeDown(), got = [];
  const off = sim.on(s => got.push(s.t));
  sim.seek(3); sim.stepForward(); off(); sim.stepForward();
  assert.deepEqual(got, [3, 4]);
});

test('dt other than 1 and events at the same instant in declared order', () => {
  const sim = K8SSIM.create({ init: { a: [] }, dt: 5, until: 20, events: [{ at: 10, id: 'x', apply: s => { s.a.push('x'); } }, { at: 10, id: 'y', apply: s => { s.a.push('y'); } }] });
  sim.seek(10); assert.deepEqual(P(sim.get().state.a), ['x', 'y']);
  sim.seek(7); assert.equal(sim.get().t, 5, 'rounds to the nearest tick');
});

test('same definition, same timeline (determinism)', () => {
  const a = nodeDown(), b = nodeDown();
  a.setSpeed(3); a.play(); for (let i = 0; i < 50; i++) a.advance(37);
  b.seek(a.get().t);
  assert.deepEqual(a.get().state, b.get().state);
});

test('an invalid definition fails with a clear message', () => {
  assert.throws(() => K8SSIM.create({}), /init is required/);
  assert.throws(() => K8SSIM.create({ init: {}, events: [{ id: 'z' }] }), /event without a valid "at" \(z\)/);
});

test('a user action mid-simulation takes effect on the next step and creates a new future when going back in time', () => {
  const mk = () => K8SSIM.create({ init: { up: true, log: [] }, until: 100, tick: (s, t) => { s.log.push(s.up ? 1 : 0); } });
  const sim = mk();
  sim.seek(10);
  sim.act({ id: 'down', apply: s => { s.up = false; } });   // takes effect at t=11
  sim.seek(20);
  assert.equal(sim.get().state.up, false);
  assert.deepEqual(P(sim.get().log.map(e => [e.t, e.id])), [[11, 'down']]);
  sim.seek(30); sim.act({ id: 'up', apply: s => { s.up = true; } });   // t=31
  sim.seek(40); assert.equal(sim.get().state.up, true);
  // go back to t=15 and act again: user actions after t=16 (including the "up" at 31) disappear
  sim.seek(15); sim.act({ id: 'up2', apply: s => { s.up = true; } });
  sim.seek(40);
  assert.deepEqual(P(sim.get().log.map(e => e.id)), ['down', 'up2']);
  assert.equal(P(sim.get().state.log).slice(10, 16).join(''), '000001');
  // reproduces exactly: another simulation with the same actions gives the same state
  const b = mk(); b.seek(10); b.act({ id: 'down', apply: s => { s.up = false; } }); b.seek(15); b.act({ id: 'up2', apply: s => { s.up = true; } }); b.seek(40);
  assert.deepEqual(P(b.get().state), P(sim.get().state));
  assert.throws(() => sim.act({ at: 5, apply: () => {} }), /only valid for the future/);
});

test('two actions at the same instant add up', () => {
  const sim = K8SSIM.create({ init: { a: [] }, until: 10 });
  sim.act({ id: 'x', apply: s => { s.a.push('x'); } });
  sim.act({ id: 'y', apply: s => { s.a.push('y'); } });
  sim.seek(1);
  assert.deepEqual(P(sim.get().state.a), ['x', 'y']);
});
