/* Kubernetes Visual — js/sim/nodefail.js (S2, usa o motor do ADR-004)
   Model of the “when a node goes down” simulator: state and rules only, no drawing. Exposes window.K8SSIM_NODEFAIL.

   Rules (same as the nodefail lesson, v1.37 defaults):
   - Each running kubelet renews its node's Lease every `lease` seconds (10 s).
   - The node lifecycle controller marks the node NotReady when the Lease goes more than `grace`
     seconds without renewal (node-monitor-grace-period, 50 s), adds the taint node.kubernetes.io/unreachable
     (NoExecute) and marks its pods as not ready, which removes them from the EndpointSlice.
   - Until the node is marked NotReady, its pods stay in the EndpointSlice: requests to them fail.
   - After `tol` seconds with the taint (default tolerationSeconds, 300 s), the pods are evicted and become
     Terminating: without the kubelet, nobody confirms the removal.
   - The ReplicaSet does not count Terminating pods and creates another right away. The scheduler puts the new pod on the Ready node
     with the fewest pods. That node's kubelet makes it ready after `start` seconds (example; depends on the app).
   - The StatefulSet does not create another db-0 while the old one exists.
   - When the node returns, the kubelet renews the Lease, the node becomes Ready and confirms removal of the evicted pods.
     No pod moves between nodes: the recreated ones stay where they were born. */
(function (root) {
  'use strict';
  var DEFAULTS = { lease: 10, grace: 50, tol: 300, start: 5, until: 900 };
  var NODES = ['node-1', 'node-2', 'node-3'];

  function initial(cfg) {
    var P = function (name, app, node) { return { name: name, app: app, node: node, phase: 'Running', ready: true, term: false, sched: 0 }; };
    return {
      cfg: cfg,
      nodes: NODES.map(function (name) { return { name: name, up: true, beat: 0, ready: true, since: null }; }),
      pods: [P('api-1', 'api', 0), P('api-2', 'api', 1), P('api-3', 'api', 2), P('db-0', 'db', 2)],
      seq: 3, feed: [], hl: {}
    };
  }

  function tick(s, t) {
    var c = s.cfg, feed = function (k, a) { s.feed.push({ t: t, k: k, a: a || {} }); };
    var load = function (i) { return s.pods.filter(function (p) { return p.node === i && !p.term; }).length; };

    // 1) kubelets renew the Lease
    s.nodes.forEach(function (n) { if (n.up && t - n.beat >= c.lease) n.beat = t; });

    // 2) node lifecycle controller
    s.nodes.forEach(function (n, i) {
      if (n.ready && t - n.beat > c.grace) {
        n.ready = false; n.since = t; s.hl.ctrl = t;
        s.pods.forEach(function (p) { if (p.node === i) p.ready = false; });
        feed('notready', { n: n.name, g: c.grace });
      } else if (!n.ready && n.up && t - n.beat <= c.grace) {
        n.ready = true; n.since = null;
        var gone = s.pods.filter(function (p) { return p.node === i && p.term; });
        s.pods = s.pods.filter(function (p) { return !(p.node === i && p.term); });
        s.pods.forEach(function (p) { if (p.node === i && p.phase === 'Running') p.ready = true; });
        feed('ready', { n: n.name });
        gone.forEach(function (p) { feed('gone', { p: p.name, n: n.name }); });
      }
    });

    // 3) eviction after the taint toleration
    s.nodes.forEach(function (n, i) {
      if (!n.ready && t - n.since >= c.tol) s.pods.forEach(function (p) {
        if (p.node === i && !p.term) {
          p.term = true; p.ready = false; s.hl.ctrl = t;
          feed('evict', { p: p.name, s: c.tol });
          if (p.app === 'db') feed('stuck', { p: p.name });
        }
      });
    });

    // 4) ReplicaSet (3 replicas, doesn't count Terminating) and StatefulSet (1 replica, fixed identity)
    var active = s.pods.filter(function (p) { return p.app === 'api' && !p.term; }).length;
    for (var k = active; k < 3; k++) {
      var name = 'api-' + (++s.seq);
      s.pods.push({ name: name, app: 'api', node: null, phase: 'Pending', ready: false, term: false, sched: null });
      s.hl.ctrl = t; feed('create', { p: name });
    }
    if (!s.pods.some(function (p) { return p.app === 'db'; })) {
      s.pods.push({ name: 'db-0', app: 'db', node: null, phase: 'Pending', ready: false, term: false, sched: null });
      feed('createSts', { p: 'db-0' });
    }

    // 5) scheduler: Ready node (no taint) with the fewest pods; tie → the lowest number
    s.pods.forEach(function (p) {
      if (p.node !== null) return;
      var cand = s.nodes.map(function (_, i) { return i; }).filter(function (i) { return s.nodes[i].ready; });
      if (!cand.length) return;
      cand.sort(function (a, b) { return load(a) - load(b) || a - b; });
      p.node = cand[0]; p.phase = 'ContainerCreating'; p.sched = t; s.hl.sched = t;
      feed('sched', { p: p.name, n: s.nodes[p.node].name });
    });

    // 6) kubelet starts the containers
    s.pods.forEach(function (p) {
      if (p.phase === 'ContainerCreating' && s.nodes[p.node].up && t - p.sched >= c.start) {
        p.phase = 'Running'; p.ready = s.nodes[p.node].ready;
        feed('running', { p: p.name });
      }
    });
  }

  function create(cfg) {
    var c = {}; Object.keys(DEFAULTS).forEach(function (k) { c[k] = cfg && cfg[k] != null ? +cfg[k] : DEFAULTS[k]; });
    var sim = root.K8SSIM.create({ init: initial(c), tick: tick, dt: 1, until: c.until, every: 10 });
    sim.down = function (i) {
      return sim.act({ id: 'down-' + i, apply: function (s, t) { s.nodes[i].up = false; s.feed.push({ t: t, k: 'down', a: { n: s.nodes[i].name } }); } });
    };
    sim.up = function (i) {
      return sim.act({ id: 'up-' + i, apply: function (s, t) { s.nodes[i].up = true; s.nodes[i].beat = t; s.feed.push({ t: t, k: 'up', a: { n: s.nodes[i].name } }); } });
    };
    sim.cfg = c;
    return sim;
  }

  /** Numbers for the panel: Ready nodes, ready endpoints, Terminating pods, failing endpoints. */
  function stats(s) {
    var api = s.pods.filter(function (p) { return p.app === 'api'; });
    var eps = api.filter(function (p) { return p.ready && !p.term && p.phase === 'Running'; });
    return {
      ready: s.nodes.filter(function (n) { return n.ready; }).length,
      eps: eps.length,
      failing: eps.filter(function (p) { return !s.nodes[p.node].up; }).length,
      term: s.pods.filter(function (p) { return p.term; }).length,
    };
  }

  root.K8SSIM_NODEFAIL = { create: create, stats: stats, DEFAULTS: DEFAULTS, NODES: NODES };
})(typeof window !== 'undefined' ? window : globalThis);
