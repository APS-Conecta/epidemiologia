<!-- SPDX-FileCopyrightText: 2026 APS Conecta -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->

# One Alertas screen, newest first

**Status: accepted, 2026-12-22.** Decided by the owner over mock-ups (#215). Supersedes
[ADR-0005](0005-nav-captions-are-labels-not-headings.md),
[ADR-0008](0008-nav-groups-do-not-collapse.md) and
[ADR-0013](0013-family-icons-where-the-isp-names-the-family.md), whose captions, groups and sector icons are gone, and the
one-pane-per-sector part of [ADR-0017](0017-six-alert-sectors-one-pipeline.md). Its fuentes and its pipeline stay.

## Context

Six sectors were six screens, so "what is new?" took six visits. A pharmacovigilance note the ISP files under two of
its categories was read twice: the test instance held 133 alerts for 123 documents on 2026-12-22.

## Decision

- **One list, merged in the browser.** The page already carries every sector; no endpoint changes.
- **One entry per URL.** Of two copies, the first sector's in `src/panes.js` is kept.
- **Newest first, under its month.** MINSAL's page gives a month and no day: its alerts open their month and show no
  day. A day is never invented.
- **Each entry names its institution**, and a button per institution narrows the list. The navigation lists screens,
  in one flat list.
- **A list nobody could read is named in one notice**, and never shown as "Sin alertas". The Departamento de
  Epidemiología is named apart from MINSAL, because its page fails on its own.
- **On a computer the list fills the window and turns pages; nothing scrolls.** An earlier Inicio held to the window
  squeezed its cards until their text overlapped (#20). Here rows are left out for the next page, never squeezed, and a
  window too low for the longest title scrolls. At 1024 px or less it is one list that scrolls.
- **The menu is three screens, and its foot is on all of them:** EPIVIGILA, which is a door and not a page, and when
  each institution was last read. An institution read from several lists is «sin contacto» when any of them is.

## Consequences

- The ISP's three categories are no longer a filter of their own; the search and the Tipo narrow within the ISP.
- `scripts/layout.mjs` holds the list to the payload: each document once, under its institution's button.
