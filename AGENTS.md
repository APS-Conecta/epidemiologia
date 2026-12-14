<!-- aps-agent-rules: start 683480799c1ec8bc422e3ac1b5788e418bba62ff; generated, edit in APS-Conecta/.github -->
<!-- SPDX-FileCopyrightText: 2026 APS Conecta -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->

# AGENTS.md: APS-Conecta/epidemiologia

These shared rules are written once in APS-Conecta/.github. The rules of this repo alone sit under "This repo", below the block.

- Language: code, identifiers, comments, tests, commits, PRs and issues are English. Text a person reads is Spanish (es-CL) in «tú». Domain terms keep the spelling `CONTEXT.md` gives them.
- Names: a shipped table, column, route, operation id or API field is never renamed; anything else is renamed only in code the change already touches.
- Change: the smallest change that fixes the root cause. DRY, KISS, YAGNI, SOLID.
- Gate: before a PR, run what CI runs (the "This repo" section lists the commands). A step not run is named in the PR, never reported as passed. Never weaken a gate; fix the input.
- Never hand-edit lockfiles, generated files, or dependency lists outside a ticket that names the dependency.
- One ticket per PR, holding every change its description claims; under 50 lines of hand-written source (generated output and upstream syncs excluded).
- Commits and PR titles: English Conventional Commits; trailer `Assisted-by: <agent>:<model>`; author = the identity of `main`'s commits; no `Signed-off-by`; never force-push `main`.
- New files carry SPDX headers (`2026 APS Conecta`, `AGPL-3.0-or-later`).
- Secrets never appear on a command line or in a log.
- Security work starts with the repo's threat model when it has one.
- Cross-repo citations: `APS-Conecta/<repo>#N` and `<repo>#ADR-NNNN`.
- Agent skills: issues on GitHub (`APS-Conecta/epidemiologia`) through `gh`, see `docs/agents/issue-tracker.md`; canonical triage labels, see `docs/agents/triage-labels.md`; `CONTEXT.md` plus `docs/adr/`, see `docs/agents/domain.md`.
- `docs/agents/` and `.github/workflows/aps-agent-rules.yml` are rendered with this block from APS-Conecta/.github: edit them there.
<!-- aps-agent-rules: end -->

## This repo

# AGENTS.md — Epidemiología (canonical repo rules)

Rules for any AI agent working in this repo. `CLAUDE.md` imports this file.

**This repo is not nested.** The suite installs this app from its signed release, and a clone is
for development only.

Cross-repo ADR citations are `repo#ADR-NNNN` (`territorio#ADR-0016`); in-repo citations stay bare. The org-wide decisions live as ADRs in the suite repository (`APS-Conecta/gestion-aio`, `docs/adr/`), the parent context to re-read for organisation-wide rules; cross-app contracts are each app's OpenAPI surface, indexed on the documentation site.

**Language.** One line decides it: **Spanish is what a clinician reads. Everything else is English.**

| Surface | Language |
| --- | --- |
| UI strings — `t('epidemiologia', …)`, `n(…)`, anything rendered in the app | **Spanish** |
| Code, identifiers, comments, test names, docblocks | **English** |
| `README.md` (and the community files the org defaults in `APS-Conecta/.github` serve) | **Spanish** — the org-wide contract |
| `CHANGELOG.md`, `CONTEXT.md`, `docs/` (ADRs, threat model) | **English** |
| `scripts/` output | **English** |
| `nextcloud.log` lines — every `LoggerInterface` message | **English** |

**Commit messages and issue comments are English, from 2026-08-08.** They were Spanish, and
everything up to that date stays Spanish — history is not rewritten. Issue *bodies* written as specs were
already English, as #1, #25 and #37 are.

## Agent skills

Domain docs, the issue tracker and the triage labels: [`docs/agents/README.md`](docs/agents/README.md).

## Working rules

- **Names:** code is English, but a domain term keeps the spelling `CONTEXT.md` gives it (`Fuente`, not
  `Source`). Rename an existing name only inside code a change already touches, and never a table, column,
  route, controller action (an OpenAPI operation id) or API field.
- **Threat model:** read `docs/threat-model.md` before any security work.
- **Gate before opening a PR** — what `ci.yml` and `release.yml` run. This repo uses **npm**, not pnpm:
  `npm ci && npm test`; one code style per language through the Makefile's target `style` (rule 13 of
  «Estándares de código»; its target `format` writes what the tools fix); the org's shared style check at the commit the `style` job of
  `.github/workflows/ci.yml` pins; `npm run build` still produces the `js/` and `css/` a clone needs to run —
  there is no committed bundle to keep current any more, and the release workflow builds and packs
  on every pull request; PHPUnit 11 in the instance image — `curl -sSLf -o tools/phpunit.phar https://phar.phpunit.de/phpunit-11.phar`, then
  `docker run --rm --entrypoint "" -e NEXTCLOUD_ROOT=/usr/src/nextcloud -v "$PWD":/app -w /app nextcloud:34-apache php tools/phpunit.phar`.
  A step you could not run is named in the PR, never reported as passed.
- **`src/` changed → `npm run build`** to run the app from a clone: `js/` and `css/` are build output,
  untracked, built and packed by the release workflow. Never commit `*.map` or `node_modules/`.
- **Never edit** `package-lock.json`, `package.json` dependencies, `composer.lock`, `composer.json` dependencies,
  `openapi.json` (generated by `scripts/openapi.sh`), `src/aps/` (vendored from aps-common).
- **Strings:** UI text is Spanish via `t('epidemiologia', '…')` / `$l->t('…')`; code, comments, commits and PR text English.
- **One concern per PR**, under 50 lines of hand-written source (rebuilt bundle excluded), and it contains every change
  its description claims.
