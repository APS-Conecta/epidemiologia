<!-- SPDX-FileCopyrightText: 2026 APS Conecta -->
<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->

# The app renews the ISP's intermediate certificate

**Status: accepted, 2026-12-22.** Decided by the owner (#208). Extends
[ADR-0014](0014-the-fuentes-follow-their-publishers.md), whose shipped intermediate becomes a starting
point instead of a maintenance obligation.

## Context

`www.ispch.gob.cl` sends only its leaf. The app shipped the missing intermediate, so each time the
leaf was reissued under another one (2026-09-15, 2026-11-12) the ISP's four fuentes failed with
`cURL error 60` until a release carried the new file.

## Decision

`CertificateBundle::get()` makes every request to the ISP. When one to `www.ispch.gob.cl` fails certificate verification,
and only then, it reads the leaf's AIA «CA Issuers» address, downloads that intermediate and repeats
the request once. A browser does the same.

- **Verification never turns off for data.** The leaf is read unverified over a connection that
  requests nothing, only to learn the address.
- **The download is trusted for what it proves.** It must be a CA certificate that chains to a root the
  instance already trusts, so it adds no authority the instance had not accepted. It goes through
  Nextcloud's HTTP client, which refuses local addresses, and stops at 64 KB.
- **It is kept in the app config**, beside the shipped file and not instead of it, so it survives
  restarts and app updates.
- **A failure has a name.** While the last answer from the ISP is a certificate that could not be
  verified, the setup check says so beside the fuentes the daily sondeo could not read. The bell does not change.

## Consequences

- A rotation costs each install one read of the leaf, one download and one repeated request, once.
- The leaf is read over a direct connection: an install that reaches the Internet only through a proxy
  cannot renew, and needs `occ security:certificates:import` or a release.
- A certificate that is expired, or whose root the instance does not trust, still fails, as it should.
