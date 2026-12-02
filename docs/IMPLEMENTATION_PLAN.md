# Kubernetes Visual — Implementation plan

> Status (11/27/2026): **Phase 1 complete and published. CKS track complete** (exam page, tips and module 06, brought forward from Phase 5 item 16). **ADRs 001–007 accepted and implemented**, including the simulation engine (S1). Also brought forward from Phase 6: on-demand language loading (ADR-003) and per-lesson pages (C3, ADR-005). **Node failure simulator (S2) is ready.** Next: S3, S4 and S5 of Phase 2. See “Progress” below.
> Backlog legend: ✅ done · 🟡 partial · no mark = not started.
> Analysis date: 11/27/2026 · Commit analyzed: `7ad7b9f` (branch `main`).

---

## Progress

| Date | Item | Status |
|---|---|---|
| 11/27/2026 | ADR-001 (Docker) | Implemented locally: `Dockerfile`, `docker/Dockerfile.dev`, `docker-compose.yml`, `Makefile`, CI in `.github/workflows/test.yml` (not yet pushed) |
| 11/27/2026 | F1 E2E tests | Implemented: 10 Playwright tests (236 steps × 2 languages, terminal, tabs, language, keyboard, desktop/mobile layout) |
| 11/27/2026 | F2 i18n parity | Implemented: `npm run test:i18n` |
| 11/27/2026 | Terminal unit tests | Implemented: 11 `node:test` tests |
| 11/27/2026 | Bug found by the tests | The “On the exam” box overflowed the width at step `sched-1` (page horizontal scroll) — fixed |
| 11/27/2026 | F4 Refactoring (ADR-002) | Implemented locally: `index.html` 80 KB → 7 KB + `css/app.css` + `js/{geometry,content,renderer,ui}.js`; `term.js` → `js/term/{lessons,files,engine}.js`; data in `data/` and `i18n/`. DOM of the 236 steps identical before/after |
| 11/27/2026 | F5 Reference version + EndpointSlice | Implemented locally: `data/meta.js` with **Kubernetes v1.37** (the version of the CKA/CKAD exams on the official Linux Foundation page, checked on 11/27/2026), shown in the side menu with a link to the source; the terminal simulates v1.37.0; `kubectl get endpointslices` (with `-l kubernetes.io/service-name=`), `get endpoints` shows the real deprecation warning (v1.33+); lesson texts and commands switched to EndpointSlice; kubeadm upgrade example now goes 1.35 → 1.36 → 1.37; `node-monitor-grace-period` = 50 s (default since v1.32, per the official documentation), with the “When a node goes down” timeline recalculated (NotReady at ~50 s, eviction at ~5 min 50 s) |
| 11/27/2026 | F6 CKA/CKAD curriculum | Checked in the official `cncf/curriculum` repository (commit `f5ab45e`): `CKA_Curriculum_v1.37.pdf` and `CKAD_Curriculum_v1.37.pdf`. All domain weights and competencies match `data/certs.js` 1:1. Source and date appear in the CKA/CKAD tabs; a unit test pins the official weights |
| 11/27/2026 | F8 Basic SEO | `<title>`, description, canonical, Open Graph (with `assets/og-image.png` 1200×630), Twitter Card, JSON-LD `Course` (259 min of content), `robots.txt` and `sitemap.xml`; unit tests. The LinkedIn preview can only be validated after publishing (LinkedIn Post Inspector) |
| 11/27/2026 | F7 Documentation and license | MIT license (code) + CC BY 4.0 (content), approved by the author; README in English and `README.pt-BR.md`; CONTRIBUTING, CODE_OF_CONDUCT (Contributor Covenant 2.1), SECURITY, CHANGELOG, ROADMAP; `docs/ARCHITECTURE.md`; lesson and animation guides; issue and PR templates |
| 11/27/2026 | F9 Lighthouse “before” | Measured (Lighthouse 13.6.0, container): mobile 71/94/74/100, desktop 99/95/74/100 (performance/accessibility/best practices/SEO). Details and what is an artifact of the local environment in `docs/lighthouse/README.md`; `make lighthouse` |
| 11/27/2026 | F3 CI | Pushed to GitHub together with Phase 1 (authorized by the author) |
| 11/27/2026 | CKS track (stage 1) | Checked `CKS_Curriculum v1.37.pdf` in `cncf/curriculum` (commit `f5ab45e`): 6 domains (15/15/10/20/20/20) and 26 competencies in `data/certs.js`, with honest coverage (4 covered, 12 partial, 10 “coming soon”, each gap pointing to a planned lesson). CKS tab at the top and a third tab in the “On the exam” box in 9 lessons. Tests: official CKS weights, a plan for every gap, `examS` parity, E2E. Stage 2 (“Advanced security” module, 5 lessons) to be done one lesson at a time with author review |
| 11/27/2026 | CKS track (stage 2) | At the author's request, the 5 lessons were done together: `hardening`, `system`, `isolation`, `supply`, `runtime` (module 06, Advanced level, 52 steps, PT/EN, CKS tips). CKS coverage: 26/26 competencies. The “On the exam” box now appears in lessons with only a CKS tip. New tests: lessons cited in the maps exist, CKS 100% covered, steps/captions equal between scenes and texts. E2E walks through 288 steps × 2 languages with no errors and no arrow crossing a block |
| 11/27/2026 | ADR-006 kubeconform + links | `manifests` (kubeconform v0.8.0 strict, schema v1.37.0 + HTTPRoute CRD) and `links` (lychee) jobs in CI; `make manifests`. The 28 YAMLs were validated beforehand against the same schemas (28/28) and a negative test confirmed that an invalid field is rejected |
| 11/27/2026 | ADR-003 on-demand language | `i18n/labels.js` (labels of both languages) + `js/boot.js` loads only `pt.js` or `en.js`; ~67–69 KB gzip less on the first visit; `file://` checked |
| 11/27/2026 | ADR-005 per-lesson pages | 54 pages (`licao/`, `en/lesson/`) with their own metadata and full text, no redirect; sitemap with `hreflang`; a test fails if they are out of date |
| 11/27/2026 | ADR-004 simulation engine (S1) | `js/sim/engine.js` with 15 tests: speed 0.5×–10×, pause, step, seek, exact rewind in time and user actions |
| 11/27/2026 | S2 node failure simulator | `#sim/nodefail` (“Simulator” button in the lesson): bring down/restore any node; Lease, NotReady, taint, EndpointSlice, eviction, ReplicaSet, scheduler and StatefulSet on the timeline; adjustable times; no pod moves. 8 model tests + E2E in PT/EN |
| 11/28/2026 | Fix: “On the exam” box tabs | Report from Júlio César (cluster-1, nodefail-1, module 06). Cause: a rule introduced with the CKS module forced the only exam that had tips even after a click. Single `CERTS_TAB` rule (data/certs.js) + unit and E2E tests (27 lessons × 2 languages, desktop and mobile). “No tips” messages fixed; CKA tip for the `review` lesson |
| 11/28/2026 | KCNA and KCSA mock exams | “Mock exams” tab (`#quiz`): 30 original questions per exam, PT/EN, distributed by the weights in `KCNA_Curriculum.pdf` and `KCSA Curriculum.pdf` (commit `f5ab45e`); real format checked in the Linux Foundation documentation (60 questions, 90 min, 75%). 9 unit tests (weights, distribution, parity, options) + 5 E2E; question links verified by CI via `docs/quiz-references.md` |

## 1. Diagnosis of the current architecture

### 1.1 Overview

A 100% static site, with no build, published from the root of the `main` branch by GitHub Pages (`.nojekyll`). There is no `package.json`, tests, CI, LICENSE or `docs/` folder.

| File | Size | Lines | Responsibility |
|---|---:|---:|---|
| `index.html` | 80 KB | 552 | All the CSS, the interface HTML and **the whole engine**: isometric projection, drawing of blocks and slabs, arrow routes, animated packets, camera, anti-overlap layout, hash routing, search, progress, theme, language, CKA/CKAD screens |
| `scenes.js` | 64 KB | 327 | Scenes for the 22 lessons, text-free and identical in both languages (`window.buildScenes(H)`, `LESSON_ORDER`) |
| `pt.js` / `en.js` | 157 / 156 KB | 421 / 421 | Texts: UI, lessons (steps, goals, “On the exam”), captions and labels |
| `certs.js` | 15 KB | 48 | CKA/CKAD domains and weights, competencies → lessons, coverage status |
| `term.js` | 121 KB | 1,202 | Simulated terminal: derives the cluster state from the diagram, `kubectl`/shell interpreter, per-lesson/step overlays, sample YAML files |

**Total:** about 593 KB unminified, all loaded on first access. Both languages are always downloaded, although only one is used. The font comes from Google Fonts.

### 1.2 Execution flow

1. `pt.js`, `en.js`, `scenes.js`, `certs.js` and `term.js` define globals on `window`.
2. The inline script in `index.html` builds the list `L` (track order + texts + scenes) and registers the listeners.
3. `show()` reads `location.hash` (`#<lesson>-<step>`, `#cka`, `#ckad`), builds the interface and calls `paint(scene, fresh)`.
4. `paint` computes sizes (`fitSizes`), separates labels (`deconflict`), creates or updates SVG groups by diffing, and animates with CSS transitions. Arrows and packets use `route()`/`link()` and SMIL (`animateMotion`).
5. `K8STERM.step()` receives the scene (always generated in English, to be deterministic) and derives the simulated cluster state.

### 1.3 Strengths (preserve)

- The isometric visual identity is consistent, with the same language of colors, icons, labels and entrance animation.
- Scenes are separate from texts, so a language can be added without touching the diagrams.
- The drawing is updated by diffing: the same object survives between steps and is animated.
- The terminal is **deterministic** and derived from the diagram, so the diagram and the output never contradict each other.
- PT/EN parity: 236 steps in each language, with 0 missing keys according to the current check.
- There are no runtime dependencies, and the site runs on any static hosting.

### 1.4 Technical problems identified

| # | Problem | Impact | Severity |
|---|---|---|---|
| T1 | Monolithic `index.html` (CSS + engine + UI in the same file) | Hard to test, review PRs and reuse the engine in the new simulators | High |
| T2 | `term.js` mixes the interpreter engine with the lesson data (overlays, YAML) | The file grows linearly with each lesson | Medium |
| T3 | Both languages are always loaded (about 313 KB) | Waste on first load, especially on mobile | Medium |
| T4 | There is no `<meta description>`, Open Graph, Twitter Card, dynamic `lang` on the initial `<html>`, sitemap or robots | No LinkedIn preview and weak indexing | High (promotion) |
| T5 | Hash routes (`#pods-3`): the crawler sees a single page | Per-lesson SEO is impossible without pre-rendering | Medium |
| T6 | There are no tests or CI. The checks (overlap, walk through all steps, terminal sweep) exist only as ad hoc scripts outside the repository | Visual regressions go unnoticed | High |
| T7 | There is no LICENSE | Legally, the code is not open source; contributions are blocked | High (author's decision) |
| T8 | External Google Fonts | Third-party request (privacy/LGPD) and +1 RTT | Low |
| T9 | Exposed debug hooks (`window.__dbg`, `window.__audit`) | Harmless, but they pollute the global API | Low |
| T10 | Global rule `[hidden]{display:none!important}` (recent fix) | Correct, but must be documented | Low |
| T11 | Accessibility not measured: the SVG diagram has no textual description equivalent beyond the caption; focus and contrast of the state colors not audited; terminal without result announcement for screen readers beyond `aria-live` | Risk of not reaching WCAG 2.2 AA | Medium |
| T12 | Packet animation via SMIL and CSS transitions; there is no speed control | The new requirement (speed, forward/back) demands its own clock | Medium |

### 1.5 Technical accuracy — points to review

| # | Point | Status |
|---|---|---|
| P1 ✅ | Reference version | The content cites v1.27 to v1.36 at different points and the terminal simulates v1.31.2. A **single reference version must be defined** (e.g. the one used by the exam at the date of consultation) and shown on the site |
| P2 ✅ | Endpoints × EndpointSlice | The lessons and the terminal use `Endpoints` (4 mentions in PT) and mention EndpointSlice only once. The `Endpoints` API has been *deprecated* since v1.33; the material must prioritize EndpointSlice |
| P3 | Networking: Service, kube-proxy and NetworkPolicy appear as blocks with arrows | They must be visually distinguished as **declarative object**, **controller** and **dataplane**, per requirement §5 |
| P4 | DNAT/SNAT, source and destination IP, ports | Not yet shown |
| P5 ✅ | `node-monitor-grace-period` (40 s → 50 s in v1.32) | Checked in the official documentation: default of 50 s. “When a node goes down” timeline recalculated (F5) |
| P6 ✅ | CKA/CKAD weights and competencies in `certs.js` | Re-checked on 11/27/2026 in `cncf/curriculum` (commit `f5ab45e`), version v1.37: CKA and CKAD match 1:1. The CKS (v1.37) was added later, with the 26 competencies covered |
| P7 | GA/Beta/Alpha/deprecated badges | They do not exist; each cited feature needs the badge and the version |
| P8 | Official references per lesson | They do not exist |

---

## 2. Inventory of existing features

> Snapshot of commit `7ad7b9f`, before Phase 1. The current state is in “Progress” and in the [CHANGELOG](../CHANGELOG.md): today there are 27 lessons and 288 steps in 6 modules, with CKA, CKAD and CKS tabs.

**Content**
- 22 lessons, 236 steps per language, in 5 modules:
  - Fundamentals: intro, cluster, images.
  - Running apps: pods, workloads, config, storage, service, network, netpol.
  - Operations: scaling, sched, rollout, probes, nodefail, helm, observ.
  - Administration: kubeadm, trouble, extend.
  - Security and overview: rbac, review.
- Each step has a title, paragraphs, “Key idea / Good to know / Warning”, “What changed”, an optional table, an optional command with Copy, and four metrics.
- “On the exam (CKA)” box per lesson, with tips and commands.
- CKA and CKAD tabs with domains, weights, competencies → lessons, a persistent checklist and a study plan.

**Diagrams**
- Isometric engine with entrance animation (drop, pop, line drawing), camera with zoom, automatic size fitting and non-overlapping labels, ground arrows with a single head in the direction of flow, animated packets (`req/heavy/hc/bad`) and highlighting.
- Controls: replay, pause and full screen. Shortcuts: ←, →, R, Space and Esc.

**Simulated terminal** (10 lessons: pods, workloads, config, storage, service, network, netpol, probes, nodefail, trouble)
- `get` (pods, deploy, rs, svc, ep, nodes, ing, ds, sts, jobs, cj, cm, secret, pv, pvc, sc, netpol, events, ns, leases, gateway, httproute, all), with `-o wide|yaml|name|jsonpath`, `-A`, `-n`, `-l`, `-w` and `--show-labels`.
- `describe`, `logs` (`--previous`, `-c`, `-l`), `exec` (env, id, cat, nc, wget, curl, nslookup), `scale`, `delete`, `run`, `create`, `apply`, `expose`, `patch`, `label`, `taint`, `rollout`, `set image`, `top`, `cordon`, `drain`, `--dry-run=client -o yaml`.
- Pipes `| grep`, `| grep -v`, `| head`, `| tail` and `| base64 -d`.
- `systemctl`, `journalctl` and `crictl` in troubleshooting.
- Read-only YAML files (`ls`, `cat`, `more`).
- “Simulated” notice, history (↑/↓), per-step command suggestions and diagram highlighting of the objects mentioned.

**Platform**
- Search (Ctrl K), per-lesson progress (`k8s-done`), competency checklist (`k8s-chk`), light/dark theme (`k8s-theme`) and language with browser detection (`k8s-lang`).
- Direct links per step (`#licao-passo`), responsive layout (desktop, laptop, mobile), credit with a link to LinkedIn and partial support for `prefers-reduced-motion`.

---

## 3. Gaps relative to the goal

> Update of 11/27/2026: §13 (basic SEO), §14 (documentation), §15 (tests and CI) and the reference version of §16 were resolved in Phase 1. In §9, the CKS track is done. Still open: per-lesson pages and `hreflang` (§13), per-lesson references and maturity badges (§16).

| Area (section of the request) | Already exists | Missing |
|---|---|---|
| §4 Node failure | `nodefail` lesson: 12 steps with timeline, taints, toleration, StatefulSet, out-of-service and terminal | **Free simulator** mode: “bring down node” button, clock with speed, pause/forward/back, real time × accelerated, EndpointSlices, scheduler choosing the node; comparison of restart × replacement × failure × drain × graceful shutdown × eviction × PDB |
| §5 Networking | `service`, `network` and `netpol` lessons | Per-packet flow (IPs, ports, DNAT/SNAT, endpoint choice), same pod / same node / another node, EndpointSlice, eBPF, MetalLB, Ingress × Gateway side by side, object/control/dataplane separation, “send request” |
| §6 Troubleshooting | `trouble` lesson: 11 steps with terminal | **Guided incident** mode: symptoms → investigate → hypotheses → root cause revealed only afterwards → fix. Of the 16 scenarios, about 7 exist as steps (CrashLoop, ImagePull, OOM, Pending, NotReady, Service without endpoints, probes); FailedMount, DNS, NetworkPolicy, PVC Pending, RBAC, Ingress/Gateway and HPA without metrics are missing as scenarios. More realistic `auth can-i` (today it always answers “yes”) and `rollout status` commands |
| §7 Autoscaling | `scaling` lesson (HPA and Cluster Autoscaler) | Sliders (CPU, RPS, queue, min/max, stabilization window), dynamic charts, VPA, KEDA (with RabbitMQ) and Karpenter |
| §8 Interactive YAML | Read-only sample YAMLs in the terminal | YAML next to the diagram with the step's snippet highlighted, per-field explanation, editable and validated parameters that change the simulation |
| §9 Tracks | Single track + CKA/CKAD tabs | Independent tracks (Fundamentals, CKA, CKAD, Networking, Troubleshooting, Advanced Ops) and a structure prepared for KCNA/KCSA/CKS |
| §10 Learning | Progress, checklist, search | Favorites, history, “continue where I left off” (partial), glossary, prerequisites, quiz, exercises, mistake review, review mode, export/import/reset progress |
| §11 UX | Theme, responsive, full screen, shortcuts, direct links | Speed control, full breadcrumbs, per-track sidebar, WCAG 2.2 AA audit, complete reduced-motion (SMIL packets) |
| §12 Performance | Small files and no framework | On-demand language loading, optional minification, self-hosted font, Lighthouse measurement (before/after) |
| §13 SEO | — | Meta tags, OG/Twitter, preview image, sitemap, robots, Schema.org (`Course`/`LearningResource`), `hreflang`, static pages per lesson |
| §14 Documentation | 4-line README | EN/PT READMEs, CONTRIBUTING, CODE_OF_CONDUCT, CHANGELOG, ROADMAP, SECURITY, architecture, lesson and animation guides, templates |
| §15 Tests/CI | Ad hoc scripts outside the repository | Versioned suite + GitHub Actions |
| §16 Accuracy | — | Per-lesson references, maturity badges, reference version |

---

## 4. Proposed architectural decisions (ADRs, require approval)

| ADR | Proposal | Reason | Rejected alternative |
|---|---|---|---|
| **ADR-001** ✅ | **Docker-driven development; static production with no build.** Always serve, test and measure in containers (`make up/test/shell/preview`); `dev` image based on `mcr.microsoft.com/playwright` with a pinned version; CI uses the same image. Details in [`docs/adr/ADR-001-docker-first.md`](adr/ADR-001-docker-first.md) | Reproducible environment (local = CI), the contributor only needs Docker; GitHub Pages stays build-free | Tools installed on the host; Vite/Next with a mandatory build |
| **ADR-002** ✅ | Split `index.html` and `term.js` into files by responsibility (`css/`, `data/`, `i18n/`, `js/`, `js/term/`) using **classic scripts** (not ES modules, which do not work on `file://`). Details in [`docs/adr/ADR-002-file-structure.md`](adr/ADR-002-file-structure.md) | Testability and reuse without losing direct file opening or requiring a build | ES modules (break `file://`); keep the monolith |
| **ADR-003** ✅ | Load the active language on demand. *Implemented with `js/boot.js` (classic scripts in order, no `import()`, to keep `file://`). Details in [`docs/adr/ADR-003-lazy-language.md`](adr/ADR-003-lazy-language.md)* | Cuts about 150 KB from the first load | Per-language bundle, which would require a build |
| **ADR-004** ✅ | **Single simulation engine** (clock with speed, pause, step by step, versioned states to go back in time), used by: node failure, autoscaling, troubleshooting and interactive YAML. *Engine in `js/sim/engine.js`, connected to the interface by the node failure simulator (S2, `#sim/nodefail`). Details in [`docs/adr/ADR-004-simulation-engine.md`](adr/ADR-004-simulation-engine.md)* | Avoids four parallel implementations (DRY) | One ad hoc animation per simulator |
| **ADR-005** ✅ | Keep the hash routes (compatibility) and **generate static pages per lesson** (`/licao/pods/`, `/en/lesson/pods/`) with their own metadata, which redirect to the hash. Generated by a script in CI and versioned, so Pages keeps serving the root | Per-lesson SEO and preview without breaking links. *Implemented with one change: the pages have the lesson text and a button to the interactive version, with no redirect (redirecting would prevent indexing). Details in [`docs/adr/ADR-005-lesson-pages.md`](adr/ADR-005-lesson-pages.md)* | Switch to the History API, which would break existing links and require a 404 fallback |
| **ADR-006** ✅ | Validate the lesson YAMLs with `kubeconform` in CI, against the schema of the reference version. Details in [`docs/adr/ADR-006-kubeconform.md`](adr/ADR-006-kubeconform.md) | “Don't make things up”: the manifests become verifiable | Manual review |
| **ADR-007** ✅ | License: MIT for the code and CC BY 4.0 for the content. Details in [`docs/adr/ADR-007-license.md`](adr/ADR-007-license.md) | Author's decision | Apache-2.0 for the code |

---

## 5. Prioritized roadmap

The phases follow the document. Each item is delivered separately, with tests and **without publishing** until you approve it.

### Phase 1 — Foundation (prerequisite for everything) ✅
1. Versioned test suite built from the scripts already in use: walk through the 236 steps × 2 languages, overlap audit, terminal sweep and translation parity.
2. GitHub Actions running the tests on PRs, **without touching publishing** (Pages keeps serving `main`/root).
3. ADR-002 refactoring with no visual change, guaranteed by visual regression (before/after screenshots).
4. Accuracy fixes P1, P2 and P6 (reference version, EndpointSlice, curriculum re-checked with a date).
5. Basic documentation: EN/PT READMEs, CONTRIBUTING, CODE_OF_CONDUCT, SECURITY, CHANGELOG and ROADMAP. LICENSE after your choice.
6. Minimal SEO: meta, OG, Twitter, preview image, `robots.txt` and `sitemap.xml`.
7. Lighthouse “before”, with real numbers recorded in `docs/lighthouse/`.

### Phase 2 — Simulations
8. Simulation engine (ADR-004): clock, speeds 0.5×–10×, pause, ±step, restart, “real time × accelerated” timeline.
9. Node failure simulator on top of the `nodefail` lesson (reusing the scene) + comparison panel restart/replacement/failure/drain/graceful shutdown/eviction/PDB.
10. Per-packet networking: “send request” mode with IP/port header, DNAT/SNAT, EndpointSlice choice, same pod / same node / another node, object/control/dataplane layers, Ingress × Gateway, eBPF and MetalLB.
11. Synchronized YAML: panel with the snippet highlighted, explained fields, copy and validated editable parameters.

### Phase 3 — Troubleshooting
12. Incident mode (symptoms → terminal investigation → hypotheses → cause → fix), with the fix locked until the investigation.
13. The 16 scenarios, reusing the terminal engine; `auth can-i` with truly simulated RBAC.

### Phase 4 — Autoscaling
14. HPA with sliders and a chart (formula `desired = ceil(current × metric/target)`, stabilization window).
15. VPA, Cluster Autoscaler, Karpenter, KEDA + RabbitMQ.

### Phase 5 — Educational platform
16. Independent tracks + structure for KCNA/KCSA/CKS. *(CKS track ready on 11/27/2026: exam page, per-lesson tips and module 06 with 5 lessons.)*
17. Per-lesson quiz, mistake review, review mode, glossary, favorites, history, prerequisites, export/import/reset progress.

### Phase 6 — Consolidation
18. Performance (ADR-003, local font), WCAG 2.2 AA accessibility (axe + manual review), per-lesson SEO (ADR-005), Lighthouse “after”, lesson and animation guides, final ADRs.

---

## 6. Backlog with acceptance criteria

Relative complexity: S (up to ~1 day), M (2–3 days), L (1 week), XL (more than 1 week).

| ID | Item | Acceptance criteria | Compl. | Depends on |
|---|---|---|:-:|---|
| F1 ✅ | Versioned E2E tests | `npm test` walks through 236×2 steps with no console errors; audit reports 0 overlaps; terminal sweep with no exceptions; runs locally and in CI | M | — |
| F2 ✅ | i18n parity | Script fails if a key, step, caption or exam box is missing in one language | S | — |
| F3 ✅ | GitHub Actions | Workflow on PR and push runs F1, F2, link-check and kubeconform; does **not** change the deploy. *Done: F1 and F2 in CI, plus the `manifests` (kubeconform) and `links` (lychee) jobs from ADR-006.* | S | F1, F2 |
| F4 ✅ | Refactoring into modules | Screenshots of all steps identical before/after (difference < 0.1%); no URL changes | L | F1 |
| F5 ✅ | Reference version + EndpointSlice | A `K8S_REF` constant shown in the footer; texts and terminal use EndpointSlice (`get endpointslices`); Endpoints cited as *deprecated* | M | F4 |
| F6 ✅ | CKA/CKAD curriculum re-checked | `certs.js` with the consultation date and link; weights and competencies checked in the official repository | S | web access |
| F7 ✅ | Open source docs | Files from §14 present, with real screenshots and local run instructions | M | ADR-007 |
| F8 🟡 | Basic SEO | Correct preview in LinkedIn Post Inspector; valid `robots.txt` and `sitemap.xml`. *Done: meta, OG, Twitter, JSON-LD, robots and sitemap, with a unit test. Still to check in LinkedIn Post Inspector (needs the author's account).* | S | — |
| F9 ✅ | Lighthouse before | Real versioned JSON and HTML reports | S | — |
| S1 ✅ | Simulation engine | Unit tests of the clock: speed, pause, going back to t−1 reproduces the exact state | L | F4 |
| S2 ✅ | Node failure simulator | The user brings down and restores any worker; Lease, Ready, taints, eviction, new pod, EndpointSlice and scheduler visible on the timeline; no pod “moves”; configurable real times | XL | S1 |
| S3 | Disruption comparison | Table and short animation for restart/replacement/failure/drain/graceful/eviction/PDB, validated against the official documentation | M | S1 |
| S4 | Per-packet networking | For each scenario in §5: source→destination IP, port, DNAT/SNAT when present, chosen endpoint; Service/EndpointSlice/NetworkPolicy drawn as objects (not as hops) | XL | S1 |
| S5 | Synchronized YAML | Step snippet highlighted; explained fields; validated editing (e.g. `replicas` 0–10) reruns the simulation | L | S1, F5 |
| T1 | Incident mode | Fix appears only after at least N relevant commands or after asking for a hint; hypotheses with feedback | L | S1 |
| T2 | 16 scenarios | Each with the 10 items from §6, logs and events in real kubectl format | XL | T1 |
| A1 | Interactive HPA | CPU/RPS control changes replicas by the official formula; live chart; stabilization window respected | L | S1 |
| A2 | VPA, CA, Karpenter, KEDA + RabbitMQ | Clear workload × resource × node difference; KEDA scales from the queue, including to 0 | XL | A1 |
| E1 🟡 | Tracks | 6 tracks, each lesson mapped to official objectives with a date | L | F6 |
| E2 🟡 | Quiz and review | Per-lesson quiz, mistake review, review mode per certification. *Done: KCNA and KCSA mock exams (30 questions each, official weights, review with explanation and link). Missing: per-lesson quiz* | L | E1 |
| E3 | Complete progress | Favorites, history, continue, export/import/reset (JSON) | M | — |
| E4 | Glossary | Terms with a link to the lesson and the official documentation; integrated search | M | — |
| C1 | AA accessibility | axe with no serious violations; 100% keyboard navigation; reduced-motion turns off packets | L | F4 |
| C2 | Performance | Lighthouse ≥ 90 (when feasible), on-demand language, local font | M | F4, F9 |
| C3 ✅ | Per-lesson SEO | Static pages per lesson with their own OG and hreflang; old hash keeps working | L | F4 |

---

## 7. Dependencies between features

```
F1 ─┬─ F3 (CI)
F2 ─┘
F1 ── F4 (modules) ─┬─ F5 ── S5
                    ├─ S1 (simulation engine) ─┬─ S2, S3, S4
                    │                           ├─ T1 ── T2
                    │                           └─ A1 ── A2
                    ├─ C1, C2, C3
F6 ── E1 ── E2
ADR-007 (license) ── F7
```

---

## 8. Testing strategy

| Type | Tool (dev-only) | What it validates |
|---|---|---|
| Unit | `node:test` (native, no dependency) | Iso projection, arrow routes, `deconflict`, terminal engine (pure `exec`), simulation clock |
| Integration | `node:test` + jsdom (optional) | `derive()` diagram → state; scene × text parity |
| E2E | Playwright | Navigation through all steps, language and tab switching, terminal, search, shortcuts |
| Visual regression | Playwright `toHaveScreenshot` | One screenshot per step × 3 widths (390, 1280, 1920) |
| Overlap | Current audit script (`__audit`) | 0 overlaps of blocks, arrows and labels |
| Accessibility | `@axe-core/playwright` | Automatable WCAG 2.2 AA |
| Translations | Node script | Identical keys and structure PT/EN |
| Links | `lychee` (GitHub Action) | External links and anchors |
| Manifests | `kubeconform` | All the YAMLs of the lessons and the terminal against the reference version's schema |
| Performance | Lighthouse CI | Versioned reports (no invented numbers) |

---

## 9. How to see the changes before publishing

Until you authorize it, **nothing goes to `main` or to GitHub Pages**. Options for previewing, to choose from:

1. **Run on your computer**: I send you a `.zip` with the files. You unzip it and run `python3 -m http.server 8082` in the folder, then open `http://localhost:8082`.
2. **Preview branch on GitHub** (e.g. `preview`), without affecting `main`. Requires authorization to *push* to that branch.
3. **Separate private preview page**, visible only to you, without touching the published version.

---

## 10. Risks, limitations and open items

- **Very large scope:** the six phases add up to several weeks of work. Delivery is incremental, one approved stage at a time.
- **Accuracy:** component behaviors, exam weights and GA/Beta status must be checked against official sources. F6 and P1 were resolved in Phase 1 by consulting the official sources (11/27/2026); each new claim still requires the same check.
- **SEO with hash:** it is only truly solved with static pages per lesson (ADR-005).
- **Lighthouse:** the numbers will be actually measured (headless Chrome). No result will be estimated.
- **License:** decided by the author: MIT for the code and CC BY 4.0 for the content ([ADR-007](adr/ADR-007-license.md)).
- **Dev tools** (Playwright, axe, kubeconform) go only into CI and the local environment, never into the published site.

### Approvals
1. ✅ ADR-001 and ADR-002: approved and implemented.
2. ✅ License (ADR-007): MIT + CC BY 4.0.
3. ✅ Preview: local server in Docker (`make up`, port 8082) and private preview in Claude.
4. ✅ Phase 1 authorized, completed and published.
5. ✅ ADR-003, ADR-004 (engine), ADR-005 and ADR-006 implemented (11/27/2026). All the ADRs in the plan are accepted.
6. ✅ S2: node failure simulator in the interface, using the engine (11/27/2026).
7. ⏳ Next in Phase 2: S3 (disruption comparison), S4 (per-packet networking) and S5 (synchronized YAML).
