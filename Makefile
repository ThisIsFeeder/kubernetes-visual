# Shortcuts for the Docker workflow. Only Docker needs to be installed.
COMPOSE ?= docker compose
DEV = $(COMPOSE) --profile dev run --rm dev

.PHONY: up down build test test-unit test-i18n test-e2e pages manifests shell serve preview lighthouse clean

up:          ## Site at http://localhost:8082 (files from the folder, no cache)
	$(COMPOSE) up site

down:        ## Stop everything
	$(COMPOSE) --profile dev --profile preview down

build:       ## Build the development image
	$(COMPOSE) --profile dev build dev

test: build  ## All tests: unit, KM/EN parity and E2E
	$(DEV) npm test

test-unit: build
	$(DEV) npm run test:unit

test-i18n: build
	$(DEV) npm run test:i18n

test-e2e: build
	$(DEV) npm run test:e2e

pages: build ## Generate the static per-lesson pages and the sitemap (ADR-005)
	$(DEV) node scripts/gen-lesson-pages.mjs

manifests: build ## Validate the lesson YAMLs with kubeconform (ADR-006)
	$(DEV) node tests/tools/extract-manifests.mjs build/manifests
	docker run --rm -v "$(CURDIR)/build/manifests:/m:ro" --entrypoint /kubeconform ghcr.io/yannh/kubeconform:v0.8.0 \
	  -strict -summary -kubernetes-version $$($(DEV) node tests/tools/extract-manifests.mjs --k8s-version | tail -1) \
	  -schema-location default \
	  -schema-location 'https://raw.githubusercontent.com/datreeio/CRDs-catalog/main/{{.Group}}/{{.ResourceKind}}_{{.ResourceAPIVersion}}.json' /m

shell: build ## Shell inside the development container
	$(DEV) bash

serve: build ## Site served by the development container at http://localhost:4173
	$(COMPOSE) --profile dev run --rm --service-ports dev npm run serve

preview:     ## Sealed image, identical to the published one, at http://localhost:8081
	$(COMPOSE) --profile preview up --build preview

lighthouse: build ## Measure the site (mobile and desktop) with Lighthouse; output in docs/lighthouse/ (NAME=after)
	$(COMPOSE) up -d site
	$(DEV) bash -c 'export CHROME_PATH=$$(ls -d /ms-playwright/chromium-*/chrome-linux*/chrome | head -1); for f in mobile desktop; do P=""; [ $$f = desktop ] && P="--preset=desktop"; npx -y lighthouse@13.6.0 http://site/ $$P --quiet --chrome-flags="--headless=new --no-sandbox" --output=json --output=html --output-path=docs/lighthouse/$(or $(NAME),latest)-$$f; done'

clean:       ## Remove test results and the node_modules volume
	rm -rf test-results
	$(COMPOSE) --profile dev down -v
