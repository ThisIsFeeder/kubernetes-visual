# ADR-003 — Load only the texts for the language in use

> Note: the app now ships English and Khmer; `pt.js` was removed.

- **Status:** accepted and implemented (11/27/2026)
- **Date:** 11/27/2026
- **Plan context:** `docs/IMPLEMENTATION_PLAN.md`, Phase 6 (C2, performance)

## Context

`index.html` always loaded both `i18n/pt.js` and `i18n/en.js`, but each visitor uses only one language. Measured on 11/27/2026 (gzip -9): `pt.js` 70.1 KB and `en.js` 68.5 KB, or 203 KB and 202 KB uncompressed. Half of that was downloaded and parsed for nothing.

Two constraints:

1. **No ES modules** ([ADR-002](ADR-002-file-structure.md)): the site must open directly from disk (`file://`), where `import()` does not work.
2. **The simulated terminal builds the scene in English** even when the site is in Portuguese (`js/ui.js`: `LANG='en'` during `st.s()`), because the names of the objects in the simulated cluster are in English. For that it needs the English labels (`TXT.en.lbl`).

The original proposal was `import()`; constraint 1 ruled it out.

## Decision

1. **Labels split out:** the short diagram labels (`lbl`) for both languages moved out of `pt.js`/`en.js` into `i18n/labels.js` (3.1 KB, 1.5 KB gzip), which is always loaded. The labels stayed identical to the previous ones (compared during the migration).
2. **Loader** `js/boot.js`, the last static `<script>`:
   - decides the language as before (`localStorage` `k8s-lang`, otherwise the browser language) and exposes it as `window.K8S_LANG`;
   - inserts, with `async=false`, `i18n/<language>.js`, `js/content.js`, `js/renderer.js`, and `js/ui.js`. Classic scripts inserted this way run in insertion order, also on `file://`.
3. **Language switching:** `setLang()` calls `window.K8S_loadLang(l, cb)`, which downloads the other file once and only then redraws the screen.

## Result

First visit: 70.1 + 68.5 = 138.6 KB gzip of texts becomes 1.5 + 70.1 KB (PT) or 1.5 + 68.5 KB (EN). That is about **67–69 KB gzip less** (≈ 200 KB less to parse). The effect on Lighthouse will be measured for real in the Phase 6 "after", with no estimates.

## Verification

- E2E test: when opening in PT, only `labels.js` and `pt.js` are requested; when switching to EN, `en.js` is downloaded and the title changes.
- Unit test: `index.html` does not reference `pt.js`/`en.js`; `labels.js` contains only labels, in both languages.
- Opening via `file://` checked in both directions (PT → EN and EN → PT), with no errors.
- All 288 steps × 2 languages remain error-free, with no arrow crossing a block.

## Alternatives considered

- **Dynamic `import()`:** breaks `file://`.
- **`document.write`:** synchronous and simple, but discouraged by browsers and by performance audits.
- **One file per lesson:** a bigger gain, but search (Ctrl K) needs all the titles; left for later, if worthwhile.

## Consequences

- **A new diagram label goes in `i18n/labels.js`**, in both languages, and no longer in `pt.js`/`en.js` (the lesson guide was updated).
- Tools that read the texts in Node load `i18n/labels.js` before `pt.js`/`en.js`.
- Switching language becomes asynchronous the first time (one file of about 70 KB gzip).
