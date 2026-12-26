# epidemiologia — build/test fence (L0-03). Shared text rules and the startup
# screen live in aps-common and are vendored here as committed subtrees: its
# PHP half in vendor/aps/common/src, its JavaScript in src/aps, where
# tree-shaking keeps what the app does not import out of the bundle. The
# sibling checkout must exist beside this repo (org layout).
APS ?= ../aps-common

# Rule 13's PHP and shell tools, each an image pinned by version and sha256. Composer's image runs php-cs-fixer from
# the dev-only composer.json, as the caller's user, so vendor/ and the fixer's cache stay the caller's.
COMPOSER := docker run --rm --memory 1g --user "$$(id -u):$$(id -g)" -v "$(CURDIR)":/app -w /app \
	composer:2.11.3@sha256:5b2137f112f939a92788ceb5e55f54859d9dbf467a44037cf7760bdda949f365
SHELLCHECK := docker run --rm --memory 1g -v "$(CURDIR)":/mnt -w /mnt \
	koalaman/shellcheck:v0.12.0@sha256:58f379f5dc85dd049c9795f66706745f7cf9c8638f5149f4a5b87c0d42de4149

.PHONY: test deps style format aps-sync aps-drift

test:
	npm test

# Vendor lands through the container, so no host PHP is needed.
deps:
	$(COMPOSER) composer install --no-interaction --no-progress

# One code style per language (rule 13 of «Estándares de código»): JS and Vue with Nextcloud's ESLint config
# (eslint.config.mjs, on the host: npm ci first), PHP with Nextcloud's coding standard through php-cs-fixer
# (.php-cs-fixer.dist.php) and shell with shellcheck. Every check runs before the target fails, so one run names
# every line to change.
style: deps
	status=0; \
	npm run lint-js || status=1; \
	$(COMPOSER) vendor/bin/php-cs-fixer check --diff || status=1; \
	$(SHELLCHECK) scripts/*.sh .githooks/pre-commit || status=1; \
	exit $$status

# shellcheck fixes nothing: what it finds is changed by hand.
format: deps
	-npm run lint-js -- --fix
	$(COMPOSER) vendor/bin/php-cs-fixer fix

aps-sync:
	@test -d "$(APS)/src" || { echo "aps-common not found at $(APS) — clone the sibling first"; exit 1; }
	rm -rf vendor/aps/common/src src/aps
	mkdir -p vendor/aps/common src/aps
	git -C "$(APS)" archive HEAD src | tar -x -C vendor/aps/common
	git -C "$(APS)" archive HEAD js | tar -x -C src/aps --strip-components=1
	rm -f src/aps/*.test.js

# vendor/aps/common/src and src/aps are committed, so they can drift from the
# package the way any vendored copy drifts from its source. ci.yml runs this target.
aps-drift: aps-sync
	@drift="$$(git status --porcelain -- vendor/aps/common/src src/aps)"; \
	if [ -n "$$drift" ]; then \
		printf '%s\n' "$$drift"; \
		echo "::error::aps-common artifacts are behind the package. Run 'make aps-sync' and commit the result."; \
		exit 1; \
	fi
