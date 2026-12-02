# ADR-002 — Split `index.html` into files by responsibility, using classic scripts

- **Status:** accepted and implemented (published with Phase 1 on 11/27/2026)
- **Related:** ADR-001 (Docker), `docs/IMPLEMENTATION_PLAN.md` item F4

## Context

`index.html` was 80 KB: all the CSS, the interface, and the diagram engine in a single `{ … }` block. `term.js` (121 KB) mixed the terminal interpreter with the data for each lesson and the sample YAML files. This made it hard to review changes, test parts in isolation, and add the simulators planned for phases 2 to 4.

The original plan suggested ES modules (`<script type="module">`). But ES modules **do not load when `index.html` is opened directly from disk (`file://`)**, because of browsers' CORS policy. Today this works, and there is no gain that justifies losing that compatibility or introducing a bundler (ADR-001: production with no build).

## Decision

Split into files by responsibility, keeping **classic scripts**. The top-level declarations (`const`/`let`/`function`) of classic scripts live in the same global lexical scope and are shared across files, so the code was split **without changing a single line of logic**, only its location.

```
index.html              page structure (7 KB)
css/app.css             all styles
data/certs.js           CKA/CKAD/CKS domains and competencies
data/scenes.js          lesson scenes (same in both languages)
i18n/pt.js, i18n/en.js  texts
js/term/lessons.js      terminal: per-lesson/step adjustments (data)
js/term/files.js        terminal: sample YAMLs (data)
js/term/engine.js       terminal: state derivation + interpreter (logic)
js/geometry.js          isometric projection, colors, icons, scene helpers
js/content.js           active language and lesson assembly
js/renderer.js          drawing: blocks, arrows, packets, camera, anti-overlap
js/ui.js                interface, navigation, and initialization
```

**Load order matters** and is documented in `index.html` and in the header of each file:
1. data (`data/*.js`, `i18n/*.js`);
2. terminal (`lessons.js` and `files.js` before `engine.js`);
3. application (`geometry` → `content` → `renderer` → `ui`).

The terminal data lives in `window.K8STERM_DATA`. The engine reads from there, so adding a lesson to the terminal now only means editing `js/term/lessons.js`.

## Verification

- The DOM of **all 236 steps + the CKA/CKAD tabs** was captured before and after (diagram SVG, panel, header, menu, and terminal) and compared: **identical**. The only difference is the random phase of the animated packets (`begin="…"`), which already varied on every load.
- `make test` (unit, PT/EN parity, and 10 E2E) passes in the container.
- The `preview` image serves the new paths (200) and returns 404 for the old ones (`/term.js`).

## Consequences

- **Positive:**
  - Smaller files with a clear role.
  - Data separated from logic in the terminal.
  - Unit tests load only what is needed.
  - Opening `index.html` directly from disk still works.
- **Negative:**
  - Without `import`/`export`, dependencies between files are implicit (global names), and the order of the `<script>` tags must be respected. An E2E test flags any loading error.
  - Top-level names cannot be repeated across files (the browser raises a redeclaration error, which helps detect it).
- **Future:** if a build ever exists (for example, to minify), we can migrate to ES modules file by file, without changing the design.
