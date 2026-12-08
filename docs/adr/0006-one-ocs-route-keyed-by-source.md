# The OCS contract is one route keyed by source, not a route per source

**Status: accepted, 2026-08-03.**
`GET /ocs/v2.php/apps/epidemiologia/api/v1/sources` returns every source this app publishes in one
response, keyed by source id, each value carrying `updated_at`, `degraded` and `items`. Recorded
because it looks un-REST, to stop the next reader splitting it back into the `/alerts`, `/reports`,
`/sanitary-alerts` shape 0.2.0 shipped. Nextcloud splits this choice by what the data *is*:

| Shape | Core example | Data |
| --- | --- | --- |
| Resource per endpoint | `groupfolders`: `/folders`, `/folders/{id}`, `/folders/{id}/acl`, … (13 paths) | Mutable things with ids, created and deleted individually |
| **One endpoint, keyed by source** | `dashboard`'s `/widgets` and `/widget-items`, both returning `ocs.data` keyed by widget id (`developer_manual/digging_deeper/dashboard.rst:462`, `:522`); `GET /ocs/v2.php/cloud/capabilities`, keyed by app | Read-only feeds one consumer renders together |

Ours is the second kind: three read-only lists, no ids, no writes, one consumer wanting all of them at
once — which the app's own page already gets through `IInitialState`. The key names the source, so
per-source `updated_at` and `degraded` survive; `CONTEXT.md` is explicit that an *alerta sanitaria
ISP* is never merged with an *alerta vigente*.

## Consequences

- A fourth source adds a key, not a route: no version bump from the route table, no container restart
  for `CachingRouter` (`README.md` § "Things that bite").
- **`…/api/v1/alerts` and `…/reports` are gone, no aliases, no grace period.** Nobody consumed them;
  incompatible, so it raised the minor to **0.3.0**. `scripts/smoke.sh` asserts both return 404, so a
  re-added contract fails the check.
- A consumer wanting one source once received all three; since the amendment below it supplies `source` and gets that source alone — cheaper than the split's round trips.
- The key set is `Sources::ALL`: the registry, not this controller, decides what the contract holds,
  which is why `openapi.json` is generated from the code and never edited by hand.
- **The accesos (tablero, EPIVIGILA) stay out of the payload.** The three reasons to route anything
  through this app are our cache, our parser, our degraded flag; a hardcoded Power BI URL has none.
- **No `sinceIds`** as `dashboard` has: premature at an hour of cache freshness and a ~30 KB payload.

**Amended 2026-12-08 (#185): where the restart is explained.** The site's «Trampas de la plataforma»
says why a route added or changed by attribute needs a container restart for `CachingRouter`
(APS-Conecta/documentation@c2c3760 `desarrollo/epidemiologia.md:309`); `README.md` links that page
from «Documentación».

## Amendment — the route takes parameters (2026-08-05, #51)

**Nothing above is withdrawn**; a call with no parameters answers as before, envelope for envelope.
`source`, `category` and `olderThan` are parameters, not a `/sources/{id}` route, which would make the
key set a URL fact instead of `Sources::ALL`; supply `source` and the response carries that source
alone, capped at one page. An unknown `source` answers **404** rather than reaching
`Sources::get()`'s default-less `match`: that loudness is for an id added to `ALL` and nowhere else,
not for a caller's typo, which must not be a 500.

**Its premise is withdrawn.** It was argued from "~357 KB of JSON in the HTML of every page load";
[ADR-0009](0009-the-isp-archive-ships-whole.md) measured the wire — the page is gzipped: 41 KB whole,
ISP payload 15,4 KB, ~126 KB projected at the full archive. The parameters stay, for other apps.

## Correction — 2026-08-18, `updated_at` removed from the envelope

This ADR describes each value as carrying `updated_at`, `degraded` and `items`, and the amendment
below adds `total` and `has_more`. **`updated_at` is gone as of 0.9.0**, and the decision itself —
one route keyed by source — is untouched.

It was removed because it was two different facts under one key and read by nobody. MINSAL's
producer filled it with the WordPress page's `modified`; the ISP's filled it with the newest
archived item's publication date. Nothing in `lib/`, `src/` or any consumer read it, and it could
not answer the one question a freshness key exists for — whether the fuente is currently
reachable — because a degraded read serves the last good copy and its `updated_at` along with it.
`fetched_at` and `degraded` are what answer that, and both stay.

It was also the last repository-internal value riding out to every browser on a public contract,
which is a small but real reason to prefer its absence.

Removing a published key is a breaking change to the OCS contract, which is why it is a release
and not a patch. The published spec had never named it correctly anyway: the same commit fixes
`openapi.json`, which had been declaring four keys while the route returned six.
