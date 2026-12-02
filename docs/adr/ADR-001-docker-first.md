# ADR-001 — Docker-driven development, static production with no build

- **Status:** accepted and implemented (approved by the author and published on 11/27/2026)
- **Date:** 11/27/2026
- **Plan context:** `docs/IMPLEMENTATION_PLAN.md`, Phase 1

## Context

Kubernetes Visual is a static site: HTML + JavaScript, with no build step, published by GitHub Pages from the root of the `main` branch. Until now, the checks (walking through the steps, checking for overlap in the diagram, running the terminal) were standalone scripts that depended on whatever was installed on the machine of whoever ran them.

The plan calls for unit tests, E2E, accessibility, visual regression, manifest validation, and Lighthouse. Each of these tools needs a specific version of Node, of the browser, and of system libraries. Without standardizing this, the result changes from machine to machine and between the local machine and CI.

## Decision

1. **All development runs in containers.** To serve the site, test, and (in the future) measure, the only dependency on the machine is Docker. The commands live in the `Makefile`:

   | Command | What it does | Container |
   |---|---|---|
   | `make up` | Serves the folder at http://localhost:8082, uncached: edit and reload | `site` (`nginx:1.27-alpine`) |
   | `make test` | Unit tests (`node:test`) + PT/EN parity + E2E (Playwright/Chromium) | `dev` |
   | `make test-unit` / `test-i18n` / `test-e2e` | Each suite separately | `dev` |
   | `make shell` | Terminal inside the development environment | `dev` |
   | `make serve` | Site served by the dev container at http://localhost:4173 | `dev` |
   | `make preview` | Sealed image, identical to what gets published, at http://localhost:8081 | `preview` |

2. **The development image** (`docker/Dockerfile.dev`) starts from the official `mcr.microsoft.com/playwright:v1.63.0-noble` image, which already has Node.js, Chromium, and the system dependencies. The version is pinned and must match that of `@playwright/test` in `package.json`. Dependencies are installed with `npm ci`, from `package-lock.json`.
3. **Production remains static and build-free.** GitHub Pages keeps serving the root of `main`. The development tooling (`package.json`, `tests/`, `docker/`, `Makefile`) is not loaded by the site.
4. **CI uses the same image** (`.github/workflows/test.yml` runs `docker compose ... run dev npm test`), so the local result is the same as CI.
5. **The tests are hermetic:** external requests (e.g. Google Fonts) get an empty response, and the result does not depend on the network.

## Consequences

**Positive**
- The environment is reproducible: the same version of Node, Chromium, and dependencies on any machine and in CI.
- A new contributor only needs Docker and `make test`.
- Future tools (axe, Lighthouse CI, kubeconform, lychee) go into the `dev` image, with nothing to install on the host.
- The `preview` image reproduces the static server and returns 404 for nonexistent files, like Pages.

**Negative / costs**
- Requires Docker to be installed (Docker Desktop on macOS/Windows).
- First `make test`: downloads the Playwright image (about 1–2 GB).
- Bumping the Playwright version requires changing two places (`package.json` and the `ARG` in `Dockerfile.dev`). A test could check this in the future.

**Neutral**
- `npm test` still works outside Docker, for anyone who prefers it, but the official path is the container.

## Alternatives considered

- **Run everything on the host** (Node + `npx playwright install`): simpler at first, but not reproducible. Rejected.
- **Dev Containers (VS Code):** a great experience, but tied to one editor. It can be added later, reusing the same `Dockerfile.dev`.
- **Build with a bundler (Vite, etc.) inside Docker:** would change the publishing process. Rejected for now (see ADR-002 in the plan).
