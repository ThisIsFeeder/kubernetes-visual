# ADR-004 — A single simulation engine

- **Status:** accepted and implemented (11/27/2026). First use in the interface: the "when a node goes down" simulator (S2, `#sim/nodefail`).
- **Date:** 11/27/2026
- **Plan context:** `docs/IMPLEMENTATION_PLAN.md`, Phase 2 (S1) and, later, S2, S4, S5, T1, and A1

## Context

Phase 2 onward calls for simulations where time matters: node failure (Lease every 10 s, NotReady after 50 s, eviction after 300 s), per-packet networking, autoscaling with a stabilization window, and guided incidents. All of them need the same things: play, pause, change the speed, step forward or back one step, jump to an instant, and restart. Doing this separately in each simulator would repeat code and give different behaviors for the same buttons.

## Decision

A single engine, in `js/sim/engine.js`, exposed as `window.K8SSIM` (a classic script, like the rest of the site, per [ADR-002](ADR-002-file-structure.md)).

1. **Declarative definition:** `K8SSIM.create({ init, events, tick, dt, until, every })`.
   - `init`: initial state (a plain, copyable object).
   - `events`: scheduled occurrences `{ at, id, apply(state, t) }`, applied at the exact instant and, when they fall on the same instant, in the order in which they were declared.
   - `tick(state, t)`: a continuous rule applied at every step (e.g. renew the Lease every 10 s).
   - `dt`: step size, in simulation seconds (default 1). `until`: end.
2. **Discrete, deterministic time:** time advances in whole steps of `dt`. The state at `t = 0` is always `init`; an event with `at: 0` takes effect from the first step.
3. **No clock of its own:** the caller invokes `advance(ms)` with the real elapsed time (for example, from `requestAnimationFrame`). The engine converts that time by the speed (0.5× to 10×) and accumulates fractions. This makes it testable without waiting for real time.
4. **Going back in time:** restore points every `every` steps (default 10). To go back, the engine restores the previous point and replays the steps. Since `apply` and `tick` are functions of the state, the result is exactly the same as the first pass, including the event history.
5. **Immutable output:** `get()` and the listeners (`on`) receive a frozen `{ t, tick, state, speed, playing, log, done }`. The interface draws from it and cannot accidentally alter the simulation.
6. **Commands:** `play`, `pause`, `toggle`, `setSpeed`, `stepForward`, `stepBack`, `seek(t)`, `restart`, `nextEventAt()` (for "jump to the next occurrence"), and `events()` (to draw the timeline).
7. **User actions:** `act({ id, apply })` schedules an action on the next step (e.g. take a node down now). It erases the user actions that were **after** it, and actions at the same instant add up: whoever goes back in time and acts again creates a new future, like undo and redo. The restore points from there on are discarded and recomputed.

## Verification

`tests/unit/sim.test.mjs` (15 tests) uses a "node goes down" model with the timings from the `nodefail` lesson:

- the clock only advances while playing, at the chosen speed (1×, 10×, 0.5×), and accumulates 16 ms frames;
- the speed stays between 0.5× and 10×;
- events fire at the exact instant and enter the history;
- going back to any instant (before, after, and in the middle of restore points) gives the same state and the same history as the first time;
- step-by-step pauses; it does not go before 0 or past the end, and stops on its own at the end;
- the snapshot is immutable, and restarting returns to the initial state;
- same definition, same timeline, whatever the rhythm of `advance`;
- an invalid definition fails with a clear message;
- user actions take effect on the next step, create a new future when going back in time, and add up at the same instant.

## First use: "when a node goes down" simulator (S2)

- `js/sim/nodefail.js`: only the model (state and rules, no drawing), with the v1.37 defaults adjustable on screen. Rules: Lease every 10 s; NotReady and the `unreachable:NoExecute` taint after 50 s without a Lease; the node's pods leave the EndpointSlice (before that, requests to them fail); eviction after 300 s (pods become Terminating); the ReplicaSet does not count Terminating pods and creates another; the scheduler picks the Ready node with the fewest pods; the StatefulSet waits for the old pod to disappear; when the node comes back, the kubelet confirms the removal. No pod changes node.
- `js/sim/ui.js`: the screen, drawn with the same `paint()` as the lessons. Controls: play/pause, speed, ±1 s (keyboard arrows), jump to the next occurrence, time bar, take down/bring back each node, and adjust the timings.
- The three files are downloaded only when someone opens the simulator (`window.K8S_load` in `js/boot.js`); the site's first load does not change.
- Tests: `tests/unit/sim-nodefail.test.mjs` (8, with the exact instants of each transition and the guarantee that no pod changes node) and `tests/e2e/sim.spec.mjs` (full flow through the interface, in PT and EN).

## Alternatives considered

- **A custom animation per simulator:** repeats code and gives different controls in each place.
- **Storing the state of every step:** simpler, but grows without bound in long simulations; restore points plus replay give the same result with bounded memory.
- **CSS/SMIL animation controlling the time:** does not allow going back to an exact state or testing without a browser.

## Consequences

- New simulators only describe state, events, and rules, and reuse the clock, controls, and timeline.
- `apply` and `tick` cannot depend on anything outside the state (randomness, system clock). If randomness is ever needed, it enters as a seed inside the state.
- The engine is not loaded by `index.html`: it comes on demand with the simulator, to avoid downloading unused code.
