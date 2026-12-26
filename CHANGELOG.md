# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Semantic versioning, still on `0.x`: **an incompatible change raises the minor.**

Written in English, like the rest of this repo outside the UI — see [`AGENTS.md`](AGENTS.md).

**One line per change, naming what moved for someone using the app or its API.** Why a change was
made belongs in the commit, the issue, or a comment beside the code.

## [Unreleased]

## [0.13.2] — 2026-12-26

### Changed

- **Startup screen (#234):** the page opens on Nextcloud's own spinner instead of a black «Cargando…» line. If the app
  has not started after 20 seconds, a grey line under it says that «Epidemiología» could not load and what to do.
- CI runs the org's shared loading check: a loading text or a spinner of the app's own fails the pull request (#235).

### Fixed

- **Inicio on a phone (#239):** with a notice shown, a long title in the highlighted alert is cut to four lines, so the
  page does not scroll. Alertas shows the title whole.
- **The notice's links (#239):** the links to the official sites are underlined, so they no longer look like the text
  beside them.
- **Admin documentation (#239):** the link in Nextcloud's app settings opens the administration guide, not the
  developer page.

## [0.13.1] — 2026-12-22

- **Inicio on a phone (#222):** with a notice shown it no longer scrolls by a few pixels inside the frame the suite draws.

## [0.13.0] — 2026-12-22

- **Alertas (#216):** one screen lists the alerts of MINSAL, the ISP and the OPS/OMS together, newest first and each
  document once, with a button per institution; it replaces the six screens the menu had (ADR-0019).
- **Short titles (#217):** the opening the ISP and the OPS/OMS repeat («Alerta de retiro del mercado N° 42/26 del
  producto farmacéutico…») becomes a small label, and Tipo filters by it; the link's tooltip keeps the whole title.
- **Alertas fills the window (#218):** two columns of whole entries with «Anterior» and «Siguiente» instead of a long
  scroll; on a phone it stays one list that scrolls.
- **Inicio (#219):** what is new, in one window: MINSAL's latest alerta vigente, the others in force, the latest of the
  ISP and the OPS/OMS by date, and the last weekly reports. One notice names whoever could not be reached.
- **Vigilancia (#220):** the weekly reports and the Tablero ETI e IRAG share one screen; the Tablero takes the height
  left, and older weeks are in «Más semanas».
- **Menu (#221):** three entries, then a card that opens EPIVIGILA and «Última lectura», which says when each
  institution was read or «sin contacto».

## [0.12.4] — 2026-12-22

- **ISP certificate (#208):** when the ISP's certificate moves to another intermediate, the app fetches the new one,
  checks it against the instance's trusted roots and keeps it, so the four ISP fuentes go on reading without a
  release; when it cannot, the setup check in Visión general names the certificate (ADR-0018).
- **Month names (#206):** the panes take a month's name from aps-common's `monthName`, in Spanish whatever the
  reader's locale.
- **Licences (#156):** `THIRD-PARTY-NOTICES.md` names the 29 components the bundle carries today.

## [0.12.3] — 2026-12-22

- **ISP connection (#140):** the four ISP fuentes read again: the app ships the GlobalSign R46 intermediate that
  the ISP's certificate chains to since 2026-11-12, in place of the R6 one.

## [0.12.2] — 2026-12-19

- **Agent rules (#194):** `AGENTS.md` opens with the org's shared block from `APS-Conecta/.github`, and
  CI runs the org's agent rules check, pinned to the commit the block names.
- **Search fold (#200):** the JS fold behind the filters and the search drops the combining marks and keeps
  spacing marks such as `´` and `·`, as the PHP `Text::fold` does (aps-common#33), so a query finds a record in
  the browser exactly when it finds it on the server; the shared fold corpus gains the two cases.
- **Shared rules and code (#196, #197, #198, #202):** the agent rules block and the check's pin are rendered at
  `APS-Conecta/.github@f55540f` (first `@1aad5d0`); `src/aps/` takes aps-common's docblock fixes (comments only),
  then its new `dates.js` (`monthName`) and `compareText` in `filters.js`, unused here yet.

## [0.12.1] — 2026-12-08

- **Filter menus (#180):** the alert panes' Año, Mes and Tipo buttons draw as tertiary buttons;
  `scripts/layout.sh` asserts it at its three widths.
- **Code style (#175, #176):** one code style per language, checked by CI: Nextcloud's coding standard for PHP,
  Nextcloud's ESLint config for JS and Vue, and shellcheck for shell; one reformat that changes no behaviour,
  listed in `.git-blame-ignore-revs`; `src/aps/` carries aps-common's own reformat.
- **Shared style check (#174):** CI runs the org's shared style check over the whole app, pinned by
  commit SHA; Inicio's tile titles size from `--default-font-size` instead of a fixed 20px.
- **Dependency refresh (lockfile only):** 15 vulnerable packages floated to patched in-range
  versions (dompurify, axios, vue, vitest, vite, among others), clearing every actionable
  Dependabot alert; the 7 remaining low-severity alerts are upstream-blocked in
  `@nextcloud/vite-config` and accepted.
- **Script container (#170):** the `scripts/` that reach the instance default `EPI_CONTAINER` to
  `aps-conecta-nextcloud`.
- **Documentation and release CI (#170, #171, #173, #186–#190):** the README opens with the Spanish
  technical landing; the README, AGENTS.md and the ADRs cite the suite repository gestion-aio, and the
  workflows and `.nextcloudignore` cite the shared workflow's header; ADR-0006, ADR-0014 and ADR-0017
  point at `certs/README.md` and the documentation site's sections they cite; `certs/README.md` records
  the 2026-10-29 chain re-check; `release.yml` pins the shared workflow that proves the release against
  gestion-aio's `apps.pub`.

## [0.12.0] — 2026-10-24

- **First signed release (0.12.0).** Releases are built and signed by the org's shared
  workflow (instalador #31), called from `.github/workflows/release.yml` pinned by commit
  SHA: a pull request builds the frontend and packs the tarball; a `v*` tag — which must
  equal `v` + the `appinfo/info.xml` version — signs `SHA256SUMS` with the app key inside
  the repo's `release` environment and publishes exactly four assets
  (`epidemiologia.tar.gz`, `info.xml`, `SHA256SUMS`, `SHA256SUMS.minisig`), proven against
  the suite's `apps.pub`. The tarball's contents come from `.nextcloudignore`, added with
  this change: the development tree (`src/`, `tests/`, `docs/`, `scripts/`, the agent
  files, the configs) stays out; `appinfo/`, `lib/`, `templates/`, `img/`, `certs/`, the
  built `js/` and `css/`, the licence and the notices travel.

  **`js/` and `css/` are build output now, not committed artifacts.** The three tracked
  bundle files (including the `.license` notices vite emits beside the bundle) leave git
  and both directories are ignored: the release builds them before packing, and
  `pack-app` refuses a committed bundle. CI's rebuild-no-drift arm goes with them, and
  `scripts/smoke.sh`'s local copy now asserts that the build produces the bundle — the
  release workflow's pack step fails a PR whose build produces none. Installing from a
  clone needs `npm ci && npm run build` first (README says so).

  **The vendored docs checker and canon are gone** (`instalador #32`, S2a): the checker,
  its profiles and the documentation workflow under `.github/`, the issue forms, the
  pull-request template and the code-owners file — the org defaults in
  `APS-Conecta/.github` serve the community files now. No `guard.yml`: the repo is
  public, so secret scanning and push protection are GitHub's, not a workflow's.

- **`appinfo/info.xml` documentation links**: the admin and developer links pointed at README anchors (`#configuration`, `#development`) that the Spanish README no longer has; they now point at `desarrollo/epidemiologia` on the documentation site.
- **README in Spanish**: the README follows the five-section Spanish contract (`Qué es`,
  `Documentación`, `Estado`, `Inicio rápido de desarrollo`, `Licencia`) and points to the documentation
  site for the long reference — the community files come from the org defaults in
  `APS-Conecta/.github` now. `AGENTS.md`' language table says so. The reference the README
  carried (configuration, update, traps, certificate rotation) and the checklist for adding
  a fuente
  now live in the development page of the documentation site.
- **Docs alignment**: the README moves installation and configuration up beside the quickstart and
  pins its OCS citation to server 34; `appinfo/info.xml`
  declares its documentation links.
- **App summary**: `appinfo/info.xml` and the OpenAPI description name the ISP's report the
  «informe semanal de circulación de virus respiratorios».
- **Unread sectors count nothing**: a sector whose publisher could not be read and that holds
  nothing — the Departamento de Epidemiología's, while epi.minsal.cl refuses the server — showed
  *0 alertas vigentes* beside its warning; its toolbar now shows no count until it has a list.

## [0.11.3] — 2026-10-02

### Fixed

- **The Departamento de Epidemiología's alertas carry the date MINSAL gives them.** Each was dated by the month its PDF was uploaded in, which is another month for 24 of the 77 — the oropouche oficio of 10 December 2024 was filed under April 2025. The pane, its Año and Mes filters and its tile on Inicio now show each row's own *Fecha*, to the day, and `date` joins its items on the OCS route; a row that names only a month keeps that month and claims no day. The Alertas vigentes sector is unchanged.
- **The search box's clear button says what it does, in Spanish.** Screen readers announced it as *Clear text*, in English, for anyone whose language is a Spanish other than `es`, `es-AR`, `es-EC` or `es-MX` (Chile's `es-CL` among them); it is now *Borrar búsqueda*.
- **Inicio's *Ver* buttons say which section they open.** A screen reader heard only *Ver 5* or *Ver la sección* on every tile; each now names its sector, and the informe card's *Ver todos* says it lists every informe.

## [0.11.2] — 2026-09-29

### Fixed

- **A host that does not answer is asked once a day, not once per fuente.** The daily check paid one 15-second timeout for each of the ISP's four fuentes in a row; now the host's first silence stands for the other three in that pass, and each is still recorded as failing.
- **One outage, one notification.** A host's failing fuentes ring one bell together, which names every fuente that failed with it — an unreachable ISP no longer notifies administrators four times.
- **The informe's weeks fit a phone.** At 360px each week's row ran 5–15px past the pane; the row now wraps.

## [0.11.1] — 2026-09-29

### Fixed

- **Inicio's tiles hold their text at every width.** On a desktop the board was held to the window's height, so with six tiles each card was squeezed shorter than its alert and the text ran on over the card below. Cards are now as tall as what they hold, and Inicio scrolls like every other pane when the board is taller than the window.
- **A tile's alert is shown at the small size, with its date underneath.** The date beside it took a third of the tile, and the ISP's long all-caps titles broke in the middle of their words.

## [0.11.0] — 2026-09-28

Five alert sectors join the one there was, all six on one pipeline — see [ADR-0017](docs/adr/0017-six-alert-sectors-one-pipeline.md), which supersedes [ADR-0016](docs/adr/0016-the-isp-has-one-job.md). Nothing leaves the OCS contract: it gains ids and optional item keys.

### Added

- **Five alert sectors**, each a pane, a navigation row and a tile on Inicio: *Departamento de Epidemiología* (MINSAL, `epi.minsal.cl`); *Medicamentos (ANAMED)*, *Farmacovigilancia* and *Vigilancia de cosméticos* (three of the ISP's alert categories); and *Alertas y actualizaciones*, under a new OPS/OMS caption.
- **Their ids on the one OCS route and in the page's state**: `epi_alerts`, `isp_anamed`, `isp_pharmacovigilance`, `isp_cosmetics`, `paho_alerts`.
- **`date`** on the items of the ISP's three sectors and the OPS/OMS's — the publisher's day — and **`tipo`** on the OPS/OMS's: `alerta`, `actualizacion` or `otro`. Both are absent, never null, where a fuente has no such fact.
- **A Tipo menu on *Alertas y actualizaciones*** — Alerta · Actualización · Otra publicación, each counted.
- **Unified search covers all six alert sectors**, each hit naming its publisher.
- **The ISP's and the OPS/OMS's sectors keep everything they have shown**, and walk two older pages once, so a post that scrolls off its publisher's first page stays in the pane.
- **An hourly job keeps an install nobody opens current**: what a publisher posts reaches Inicio within about two hours.

### Changed

- **Inicio is one tile per alert sector**, in navigation order — its latest item whole, its date, its publisher and its own degraded state, with a button into its pane — then the informe's card.
- **A host that refuses or times out holds every fuente it serves.** One brake and one cooldown per host: the ISP's informe and its three alert feeds wait together instead of each paying its own 15 s, and a queued refresh re-asks the host before it fetches.
- **A fuente with nothing stored costs one synchronous attempt per cache lifetime**; after that its sector answers at once, degraded, and refreshes behind the response.
- **The nightly job no longer reads the fuentes**: it walks the back catalogues and keeps the informes' documents, and the hourly job keeps everything fresh.
- **The navigation footer credits MINSAL, the Instituto de Salud Pública and the OPS/OMS.**
- **The upgrade rewrites `epidemiologia_alert`'s primary key** to (fuente, url) and adds a publication day, a tipo and titles up to 1000 characters. Nextcloud has no down-migration: dump the database first.

### Fixed

- **A degraded pane with nothing to show no longer says *Sin alertas*** beside its warning — a list nobody could read was rendered as reassurance.
- **0.10.0 has its tag.** The README said `v0.10.0` existed and it did not; it now marks the commit that shipped 0.10.0, so `gestion` can build that tarball the way its `VENDOR` says.

## [0.10.0] — 2026-09-20

**Breaking:** `sanitary_alerts` is removed from the published OCS contract and every narrowing parameter answers **400** — an incompatible change raises the minor, hence 0.10.0. See [ADR-0016](docs/adr/0016-the-isp-has-one-job.md).

### Added

- The app's mount shows its loading state instead of a blank frame while the bundle boots —
  spinner and `<noscript>` from the suite theme, the same component in every custom app.
  Vue's mount replaces the stub's children on boot, so it removes itself.
- A render error in any pane now shows *"No pudimos mostrar esta sección"* instead of a blank page.
  The panes are shown with `v-show`, so every pane is mounted at once and one throwing pane took the
  whole app down on load — and an empty page looks exactly like the instance being broken. The error
  still reaches the browser console and any app-level handler, so the fallback does not cost a
  diagnosis.
- **The app's first two tables persist both surviving fuentes.** The informes are one row per (year, semana); the in-force alertas are a url-keyed set. An app update no longer takes the informes with it when the platform empties the cache, and search self-heals without a fetch ([ADR-0015](docs/adr/0015-the-fuentes-persist-and-the-fetcher-introduces-itself.md)).
- **Each informe's document is kept, once, and served by the instance.** A row whose document is archived links `/informe/{year}/{semana}` — the copy answers when the publisher's own link dies, and a revised document replaces its copy instead of arriving as new.
- **A daily refresh job keeps an install nobody opens current.** New informes and their documents arrive within a day of publication; the probe stays the only writer of the failure counts.
- **A repair step wipes the retired fuente's residue** — its two probe config keys and any notification rows its outages filed — idempotently, on install and after migrations.
- **Every outbound request names itself**: `User-Agent: APS-Conecta-Epidemiologia/1.0 (+https://github.com/APS-Conecta/epidemiologia)`, so a publisher's WAF sees a visitor it can identify.

### Changed

- **The alertas vigentes are read from the page MINSAL publishes the in-force set on.** The host this
  fuente used has answered a hard 403 to every network tried since October 2025, so it had no reachable
  content at all; MINSAL moved the alerts itself and the app follows the publisher. **13 alertas
  vigentes**, titled by MINSAL's own table rather than by the anchor text. **Eight of the thirteen link
  a PDF back to the old host and those links do not resolve** — for anyone, from anywhere, with no
  archive copy in existence; they are rendered exactly as MINSAL publishes them, unmarked.
  [ADR-0014](docs/adr/0014-the-fuentes-follow-their-publishers.md).
- **The weekly informe now comes from the ISP, and its pane is called *Circulación de Virus
  Respiratorios*** — the publisher's own title for it. The previous publisher's informes were not moved
  anywhere and have no reachable home. The admin bell and *Administración → Visión general* name it the
  same way, so *ETI/IRAG* now appears only on the **tablero**, which really is MINSAL's report. The
  pane's navigation row moved from the MINSAL group to the ISP's, its degraded notice links the ISP,
  and the fuente keeps one informe per **semana epidemiológica** — the ISP publishes only the current
  one; the series is read from its feed and persisted now
  ([ADR-0014](docs/adr/0014-the-fuentes-follow-their-publishers.md),
  [ADR-0015](docs/adr/0015-the-fuentes-persist-and-the-fetcher-introduces-itself.md)).
- **Installing no longer requires importing the ISP's intermediate certificate by hand.** The app ships
  the certificate `www.ispch.gob.cl` omits from its chain and merges it with the instance's own trust
  anchors for its ISP requests only; verification is unchanged and `verify => false` is still forbidden.
  The ISP's leaf expires **2026-11-23** — if the issuer rotates, `certs/README.md` carries the one
  command that re-derives the replacement from the live certificate.
- **The app's summary and description name what it actually shows, and so does the published OCS
  contract.** All three advertised *informes IRAG*, which was the previous publisher's name for a
  document this app no longer reads; `openapi.json` is generated from the summary and had not been
  regenerated.
- **An ISP outage now says what failed.** The single warning an administrator sees carries the
  underlying error — `cURL error 60: SSL certificate problem`, for instance — instead of only *"No
  ISP feed could be reached"*. Per-feed causes stay at `debug`, which Nextcloud does not log by
  default, so that line was the only one there was.
- **A MINSAL feed that could not be read no longer reports itself as one that returned nothing.**
  Both degrade and both serve the last good copy, but *"returned 0 items"* is a claim about MINSAL
  that is false when MINSAL was never reached — and a body that is not a page (a WAF block, a proxy
  error) previously produced no log line at all.
- **The weekly informe is read from the ISP's feed**, no longer scraped from the page it links. The year of a semana comes from the feed's `pubDate` in the publisher's own timezone, a reissue replaces its own week, and the series backfills itself once from the feed's pages.
- **A publisher that answers 4xx or 5xx arms the freno.** The app stops re-asking that host on the doubling curve; the daily probe is the one ask that still goes through, so a host that answers again is read again the same day. A timeout or a TLS fault keeps the five-minute cooldown — those lift on their own, a refusal does not.
- **`?source=reports` answers the whole series.** The 100-item cap and its cursor machinery are gone; a narrowing parameter is refused loudly on every source.

### Removed

- **The ISP's alertas sanitarias retired** with their pane, their vocabulary and their probe: MINSAL owns the alertas, the ISP keeps only the weekly informe ([ADR-0016](docs/adr/0016-the-isp-has-one-job.md)). 1.022 lines of `IspRepository` and its suite went with them.

### Fixed

- **A CA bundle that only half-wrote can no longer poison the ISP's own fuente permanently.** The merge
  is written beside its destination and renamed onto it, so the identity path only ever holds a whole
  bundle. Written straight to that path, a truncated file stayed there under a correct name and a
  correct owner — every later request trusted it and none rebuilt it, so the fuente failed
  `cURL error 60` until the instance's anchors happened to change.
- **The daily sondeo can see the alerts page change again.** It compared a publication date the
  publisher does not move — that date read June while the page listed alerts dated July — so it
  reported no change straight through real edits, which is the one thing a detector must not do. It
  now compares the alerts it parsed.
- **A fuente in estado degradado no longer fails `scripts/layout.sh`.** An outage upstream was reported
  as six layout failures in the alerts pane; the filter-count checks a degraded fuente cannot answer
  are now skipped by name, and the structural ones still run.
- The OCS route's published description said `total` and `has_more` were missing from the contract.
  They have been in it since 0.9.0; the sentence was a record of the fixed defect left in the present
  tense, and because the docblock *is* the spec source it was served to every consumer as the
  contract's own description of itself.

## [0.9.0] — 2026-08-18

### Added

- A shared accent-folding conformance table, read by both suites. `fold()` exists twice — PHP for
  OCS and global search, JS for the in-browser filter — and the two agreed only by coincidence, so
  a change to either could make searching and filtering return different sets for the same query
  with nothing going red. One edit to `tests/unit/fold-cases.json` now fails a test in each.

### Changed

- The four ISP families the publisher names in its own slugs — medicamentos, dispositivos,
  cosméticos, desinfectantes — carry a distinct icon in the navigation instead of sharing one.
  *Sin familia declarada por el ISP* deliberately keeps none, because a glyph there would invent the
  classification the shared icon existed to prevent.
  [ADR-0013](docs/adr/0013-family-icons-where-the-isp-names-the-family.md).
- An ISP alert whose title opens by repeating a category tag on its own row now shows that preamble
  quietly, so the eye lands on the product rather than on the fourth *ALERTA DE RETIRO DEL MERCADO*
  in a column. **Nothing is removed** — the whole title stays in the link and in the accessibility
  tree — and a title whose preamble is not repeated on its row is untouched. Measured on the real
  feeds: three consecutive retiro alerts share 63 identical characters before the product name.
- The ISP family chosen from the navigation now shows as a token like every other filter, and
  dismissing it returns to the whole archive — heading, highlighted row and tokens moving together.
  Widening that way keeps a chosen category, which switching between families still clears: a token
  saying *Medicamentos* takes Medicamentos with it and nothing else.
- Both alert panes keep their toolbar on screen while the list scrolls, and show what is narrowing
  it as dismissible tokens beside the count. The ISP archive is 276 rows and ~18.500px tall; past
  the fortieth row nothing said which year, month, search or category was applied, while the empty
  state said *"Ninguna alerta del ISP coincide con esos filtros"* about filters that had scrolled
  out of sight. Clearing one is now a click on the token rather than hunting for the control that
  set it.

### Removed

- **`updated_at` is gone from the OCS envelope.** It was two different facts under one key —
  MINSAL's WordPress `modified` on one fuente, the newest archived item's date on the other — and
  nothing read it. It could not answer the question a freshness key exists for, because a degraded
  read serves the last good copy and its `updated_at` with it; `fetched_at` and `degraded` answer
  that and both stay. Removing a published key is a breaking change to the contract, hence a minor
  release. See [ADR-0006](docs/adr/0006-one-ocs-route-keyed-by-source.md) § Correction.

### Fixed

- The "could not reach" and "nothing published" notices now name the source instead of printing a
  literal `%s`. Both called `t()` with printf syntax and an array; it substitutes `{nombre}` from an
  object, so the placeholder reached the screen. They render only when a fuente is unreachable —
  the one path a working network never exercises.
- **`openapi.json` was describing a narrower envelope than the route returns.** `total` and
  `has_more` were added so a capped response could be told from a complete one, and the docblock
  the extractor reads was never updated — so the published contract named four keys while the
  route returned six, and a consumer reading the spec could not discover that paging exists. The
  spec now names all five and marks the two paging keys optional, which is what they are: they
  appear only when a source is named.

## [0.8.0] — 2026-08-06

### Changed

- `refresh()` is private in both repositories. Nothing outside them ever called it, and its
  signature published two implementation facts: the raw cache-entry shape, and a freno ADR-0010
  says lives inside the class. `IspRepository`'s public interface goes from five members to four.
- The TTL-honouring cache double is shared instead of byte-identical in both repository suites.
  The rule it encodes is subtle — entries carry an **absolute** expiry, because `$now` is
  per-repository — and a single edit to it now fails a test in each suite, where before the two
  agreed only by coincidence.
- The filter pair both alert panes carry — the search box, the year, the month, and the rule that
  clears a month the newly chosen year does not have — moved to `src/filters.js`. It was
  byte-identical in both files, comment included, and **had no test in any language**. It has six
  now. Each pane keeps what is genuinely its own: the ISP composes family and category on top.

## [0.7.0] — 2026-08-06

### Fixed

- The ISP archive is emptied by **any** app on the instance being installed, enabled, disabled or
  updated — Nextcloud's distributed-cache namespace is keyed by every enabled app's version. It
  rebuilds in about three days of walking; a refresh that finds nothing now says so, instead of the
  pane silently understating the archive. [ADR-0012](docs/adr/0012-the-archive-is-a-cache-and-any-app-update-empties-it.md) (#101).
- **27 of 75 MINSAL alerts reached a clinician titled "Descargar Documento"** — 36 % of the pane,
  since 0.1.0. The page is a table whose third cell is a link label; the name is in the first cell.
  An anchor text used by more than one row is now read as a label, not a title (#100).
- The same PDF, linked from two rows of MINSAL's own table, was listed twice and duplicated a Vue
  key (#104).
- Seven ISP titles carried whitespace `trim()` cannot see, rendering as a visible indent (#104).
- The outage log line always claimed "24 intentos" whatever the freno had left to attempt (#104).
- Administración → Visión general asserted the result of a daily probe that had never run — for
  about 29 hours after every install. It now says so instead (#102).
- Three narrowings answered 200 with an empty list: a blank `category`, a category the ISP does not
  publish, and an `olderThan` that is not an instant. All three answer 400 (#103).
- A narrowed response is capped at 100 and said nothing about it, so naming a source returned fewer
  items than not naming one. Every source now carries `total` and `has_more` (#103).

## [0.6.0] — 2026-08-05

### Fixed after review

- `get()` released a lock it had never acquired: the `add()` was conditional and the `remove()` was
  not, so a cold reader deleted the lock of whoever was mid-walk. The test passed while executing it.
- A backfill page that can never be read stalled that category's walk forever and silently. Three
  tries, then the walk steps over it and says so.
- The hourly write rebuilt each entry from an explicit key list, dropping the fields the backfill
  owns. It spreads the stored entry now, so the class of bug is gone rather than the instance.
- An oversize response was cached as a healthy empty archive for thirty days. The cap moved from
  `parse()` into `fetch()` and `page()`: too big to read is *unreachable*, not *empty*.
- `search()` paid for the whole of `present()` before its own empty guard, on every unified search.
- `layout.mjs` check 8 hard-required a `Cosméticos` row, which exists only when the archive carries
  a cosmetics alert — a red suite for a data reason. It walks whichever family is there, or skips.
- `layout.mjs`'s usage message still told you to pass the token on the command line.
- `probe()`'s docblock claimed it does not touch the freno. It does, in both directions, and the
  cost is 26 requests rather than 24.

### Fixed

- The ISP archive could stop accreting for good: a Redis flush left the cursor claiming a walk whose
  data was gone, one unreadable 200 retired a category permanently, and a failing backfill page
  braked the hourly feed (#74).
- The daily probe reported the ISP healthy while it was down — with every category braked it
  attempted nothing, and that was answered as "nothing is wrong" (#75).
- One ISP walk at a time: every stale page load used to start its own 24-feed fan-out and could
  exhaust the PHP-FPM pool. A cold cache still fetches (#76).
- A response larger than 512 KB is not read; a 3 MB feed exhausted the image's 512 MB in the
  parser (#76).
- The revision marker was stamped in the server's UTC, so a revision seen after 20:00 in Chile was
  labelled tomorrow. The three conversions to a Chilean day are one helper (#77).
- The ISP pane rendered days in the reader's timezone while filtering on the publisher's (#77).
- Global search bypassed `present()`, shipping the revision fingerprint and a different day than
  the pane (#78).
- A stored URL that is not `https://` no longer leaves the repository (#78).
- A narrowing MINSAL cannot express is refused while the fuente is empty too, instead of answering
  200 with an empty list (#78).
- `layout.mjs` check 6 pointed at a pane with no toolbar, so it printed ok about filters it never
  opened; it now fails when it finds no menus at all (#79).
- The rail's active chip carries `aria-pressed`, and a row's category buttons toggle like the rail
  instead of assigning (#79).
- Inicio's "Ver las N alertas del ISP" landed on whatever family was last selected (#80).
- The ISP navigation lists the families that carry alerts, not all five. The pane's own row,
  **Alertas del ISP**, stays unconditional so a degraded ISP keeps a destination (#80).
- `layout.mjs` check 8, the only one that navigates between panes, walks family → Inicio → the
  card's link and asserts where it lands (#80).
- Seven accessibility and wording defects: a green dot asserting unmeasured health, a heading level
  skipped on desktop, the semana epidemiológica printed with no word naming it, an `aria-label`
  erasing the visible label, two external links without `rel`, a result count with no live region,
  and four wordings for two facts (#81).
- The 4,9 MB source map and `vitest.config.js` were served with no authentication; `smoke.sh` now
  asserts it anonymously (#83).
- Neither dev script passes an app password as a command-line argument, and `smoke.sh`'s `occ()`
  keeps stderr (#83).

### Changed

- The backfill cursor lives in its category's own cache entry, so it cannot outlive the archive it
  describes. `IspRepository` no longer takes `IAppConfig`; `backfill-*` config keys are orphans.
- A braked category is logged at `warning`, so one dead feed is visible at the default level.
- `scripts/layout.mjs` reports in English, and the comments in `appinfo/info.xml` and `.htaccess`
  are English. Nothing a clinician reads changed (#82).

## [0.5.0] — 2026-08-05

### Added

- The whole ISP archive is kept, not the newest 60 — one cache entry per category, accreting (#47).
- The archive backfills itself two pages an hour, with a per-category cursor (#49).
- A failing category backs off, doubling from 2 h to a 24 h cap, instead of being asked hourly (#60).
- A revised alert is replaced in place and marked *actualizada*, keeping its publication date (#50).
- The OCS route takes `source`, `category` and `olderThan`; no parameters answers as before (#51).
- Five ISP families in the navigation under the pane's own row, and a subcategory rail (#52).
- The ISP feeds are asked conditionally; an unchanged feed answers `304` with no body (#48).
- A JS test runner (Vitest) and the frontend logic under it (#44).
- `LICENSE`, SPDX headers on the `lib/` files that lacked them, and four self-assertions (#53).
- `layout.mjs` check 7: the navigation must fit its column at every viewport (#52).

### Changed

- The sondeo's failure count has an interface, `ProbeRecord`, instead of two shared config prefixes.
- The publication day is rendered in the publisher's timezone, derived on read from the stored
  instant — one alert of 173 on the live archive was a day late.
- The revision fingerprint no longer leaves the repository.

### Fixed

- The ISP pane had three names for one destination, and `layout.mjs` check 5 held throughout because
  "Todas" *was* a nav name.
- `Alertas vigentes` told a reader their search matched nothing when MINSAL had returned nothing.
- A row could print a family tag repeating a category it already showed.
- A MINSAL narrowing was answered with an empty list labelled as if filtered; it answers **400**.
- A cache entry in an older shape is ignored rather than half-read.
- A non-RSS body from the ISP no longer wipes the archive (#42).
- An outage no longer costs a fetch on every page load (#43).
- The filters never said what was filtered (#44).
- The version was written in three places and two were wrong (#53).
- The test cache double ignored TTL and `remove()`, so a test passed for the wrong reason.

## [0.4.0] — 2026-08-03

### Added

- One toolbar row and one filter model for every list pane, with counts in the menus.
- `scripts/layout.sh`: a headless layout gate at 360, 768 and 1366 px (#40).
- CI (`.github/workflows/ci.yml`): the unit suite and the bundle check, on `main` and on pull requests.
- One name per pane, in `src/panes.js` — each answered to two or three before.
- `fuente` and `sondeo` in the glossary; ADR-0007 and ADR-0008.

### Changed

- The navigation groups by publisher, once, and its footer credits both.
- Inicio's card titles match core's Dashboard; headings are lighter below the breakpoint.

### Removed

- Six pieces of decoration and 878 characters of prose that told nobody anything.

### Fixed

- The app could render with stale CSS, or none, and say nothing.

## [0.3.0] — 2026-08-03

**Breaking:** one OCS route keyed by source. `/alerts` and `/reports` are gone, with no aliases —
see [ADR-0006](docs/adr/0006-one-ocs-route-keyed-by-source.md).

### Added

- `Service/Sources.php`, the catalogue of what sources exist and who owns each.
- `IspRepository::search()`, cache-only, so ISP alerts reach the global search box.

### Changed

- `MinsalReachable` is now `SourcesReachable`; probe counters are renamed to catalogue ids.
- The page receives one `IInitialState` key instead of one per source.
- `README.md` and this file are now in English.

### Fixed

- A notification about the ISP said MINSAL.
- Administración → Visión general stayed green during an ISP outage.

## [0.2.0] — 2026-08-02

**Breaking:** the API moved to OCS.

### Added

- `ISetupCheck` in Administración → Visión general.

### Fixed

- A `javascript:` URL from MINSAL reached `href` unvalidated.
- `intl` was an undeclared hard dependency.
- The daily probe could fill the notification bell forever.
- The tab widget broke the `tablist` ARIA contract.
- The tablero's iframe leaked the intranet URL to Microsoft on every load.
- The app shipped no icon, so the menu showed the generic placeholder.

## [0.1.0] — 2026-08-01

First release. Alertas vigentes, the weekly ETI/IRAG report, MINSAL's embedded dashboard and a link
to EPIVIGILA. A read-through caching proxy, with no database.
