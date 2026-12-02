# ADR-007 — License: MIT for the code, CC BY 4.0 for the content

- **Status:** accepted and implemented (author's decision, published on 11/27/2026)
- **Date:** 11/27/2026
- **Plan context:** `docs/IMPLEMENTATION_PLAN.md`, Phase 1 (F7)

## Context

The repository had no license. Without one, nobody can legally reuse, adapt, or contribute to the project, even though it is public. The project mixes two kinds of material: **code** (isometric engine, simulated terminal, tests, Docker) and **educational content** (lesson texts, captions, exam tips, scenes, and certification maps).

## Decision

- **Code: MIT** ([`LICENSE`](../../LICENSE)). Permissive and short, compatible with use in companies and courses.
- **Content: CC BY 4.0** ([`LICENSE-CONTENT.md`](../../LICENSE-CONTENT.md)). Allows copying and adapting the lessons, including commercially, as long as the author is credited.
- `LICENSE-CONTENT.md` lists what is content (`i18n/`, scenes and maps in `data/`) and what is code.
- Trademark notice: Kubernetes® is a registered trademark of The Linux Foundation; CKA, CKAD, and CKS are certifications of the CNCF / The Linux Foundation; the project is independent.

## Alternatives considered

- **Apache-2.0 for the code:** brings an explicit patent grant, but is longer; for a static educational site, MIT is enough.
- **A single license for everything:** software licenses do not fit educational text well, and CC BY 4.0 is not recommended for code.

## Consequences

- Contributions come in under the same licenses (see `CONTRIBUTING.md`).
- Anyone reusing the content must credit the author.
