# ADR-006 — Validate the lesson YAMLs with kubeconform in CI

- **Status:** accepted and implemented (11/27/2026)
- **Date:** 11/27/2026
- **Plan context:** `docs/IMPLEMENTATION_PLAN.md`, F3 and the "don't make things up" rule

## Context

The simulated terminal shows 28 sample manifests (`js/term/files.js`): Pod, Deployment, StatefulSet, Service, Ingress, HTTPRoute, NetworkPolicy, and others. They are read by people studying and copied into real clusters. A misspelled or misplaced field would go unnoticed, because nothing on the site applies these YAMLs to a cluster.

## Decision

1. **Extractor:** `tests/tools/extract-manifests.mjs` reads `FILES` and `FILEV` from `js/term/files.js` and writes one file per manifest to `build/manifests/` (a folder ignored by git). With `--k8s-version`, it prints the reference version from `data/meta.js` (today `1.37.0`), so the schema follows the content.
2. **Validation:** the CI `manifests` job runs the official image `ghcr.io/yannh/kubeconform:v0.8.0` in `-strict` mode (an unknown field is an error), with:
   - `-schema-location default` → Kubernetes schemas from `yannh/kubernetes-json-schema` (`v1.37.0-standalone-strict`, checked in the repository on 11/27/2026);
   - the `datreeio/CRDs-catalog` catalog for CRDs (Gateway API HTTPRoute, `gateway.networking.k8s.io/httproute_v1.json`, also checked).
3. **Links:** the `links` job runs `lycheeverse/lychee-action@v2.9.0` on all `.md` files, ignoring local addresses (`localhost`) and LinkedIn, which blocks bots.
4. **Local:** `make manifests` does the same with Docker. A unit test (`tests/unit/manifests.test.mjs`) does a quick check without network: `apiVersion`, `kind`, `metadata.name`, and no tabs.

## Verification done before enabling

The 28 manifests were validated against the same `v1.37.0-standalone-strict` JSON schemas (and the HTTPRoute one) with Ajv: 28 valid. A negative test, replacing `containerPort` with `containerPortt`, was rejected as expected.

## Alternatives considered

- **Install kubeconform in the `dev` image:** would download a binary on every image build; the official image in CI is simpler and already has a pinned version.
- **Validate with `kubectl apply --dry-run=server`:** requires a real cluster in CI; heavier and slower.
- **Manual review:** this is what existed, and it does not scale.

## Consequences

- Changing `K8S_REF` in `data/meta.js` automatically changes the schema used.
- If a schema for the version is not yet published, the job fails. This is the desired behavior: the reference version must have a schema.
- The job depends on the network (ghcr.io, raw.githubusercontent.com). A network failure shows up as a CI error, not a content error.
