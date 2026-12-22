# ISP intermediate certificate

`gsgccr46alphasslca2025.crt` is public Certificate Authority material. It is not
a secret and contains no private key — it is the same bytes anyone's browser
already downloads and trusts when it visits `https://www.ispch.gob.cl/`.

## Why `.crt` and not `.pem`

This file is `.crt`, deliberately, and **must keep that extension**. It is the
more correct name on its own terms: GlobalSign itself publishes this exact artifact at
`http://secure.globalsign.com/cacert/gsgccr46alphasslca2025.crt` — `.crt` is
the upstream's own filename, not one invented here. `.crt` is the
conventional extension for a certificate; `.pem` names a text *encoding*
(base64 with header/footer lines), and that encoding is shared by
certificates, CSRs and private keys alike — which is exactly why a bare
`.pem` is the ambiguous, suspicious-looking case and `.crt` is not. The
bytes in this file are PEM-encoded text.

Using `.pem` buys nothing here and re-flags the file for every name-based
secret check — don't.

## It is safe to ship despite looking secret-shaped

The `.crt` extension does not weaken what the checks are actually for. This file
provably contains exactly one `BEGIN CERTIFICATE` block and no key material:
the pre-commit hook's gitleaks (`.githooks/pre-commit`, configured by
`.gitleaks.toml`) content-scans it like any other file rather than trusting
its name, and GitHub's secret scanning and push protection cover the whole
repository.

## Why it is here

`www.ispch.gob.cl` serves only its leaf certificate; it never sends the
intermediate that chains that leaf up to a root. A browser recovers by
chasing the certificate's AIA (Authority Information Access) extension and
fetching the missing link on its own. PHP, curl and Guzzle do not do this —
without the intermediate in the trust store they cannot build the chain, so
every request to the ISP fails TLS verification (`cURL error 60: unable to
get local issuer certificate`), and the app reports a generic outage instead
of the real cause.

Shipping this file lets `OCA\Epidemiologia\Service\CertificateBundle` merge
it into the instance's own trust anchors at request time, so a fresh install
works on any machine with no manual import.

## Where it came from

Fetched from the leaf certificate's own AIA "CA Issuers" URL:
`http://secure.globalsign.com/cacert/gsgccr46alphasslca2025.crt` (DER, converted
to PEM). Subject: `C = BE, O = GlobalSign nv-sa, CN = GlobalSign GCC R46
AlphaSSL CA 2025`.

## When the ISP changes issuer

The app replaces the intermediate itself
([ADR-0018](../docs/adr/0018-the-app-renews-the-isps-intermediate.md)), so a
rotation needs no release. This file is where a fresh install starts. If the
renewal fails, Administración → Visión general says so after the next daily
sondeo; an install that reaches the Internet only through a proxy
always needs the manual route. To replace the file by hand, read the current
intermediate's URL from the live leaf:

```bash
echo | openssl s_client -connect www.ispch.gob.cl:443 -servername www.ispch.gob.cl 2>/dev/null \
  | openssl x509 -noout -ext authorityInfoAccess
```

Download the URL named under "CA Issuers", convert DER to PEM if needed
(`openssl x509 -inform DER -in new.der -out gsgccr46alphasslca2025.crt`), and
replace this file — keeping the `.crt` extension (see above).

## Re-check record

- **2026-12-22** (#140): replaced. The leaf reissued on 2026-11-12 (`*.ispch.gob.cl`, serial
  `5624B53F0E37BE80410BE0E0`, notAfter 2027-05-30 18:08:22 GMT) chains to
  `GlobalSign GCC R46 AlphaSSL CA 2025` instead of the `R6` one shipped until then, so every ISP
  request failed with `cURL error 60`. The new intermediate (SHA-256
  `D2:AC:9D:CC:7A:25:50:29:A5:F5:18:0D:63:F1:A9:ED:60:E1:14:12:A8:5C:14:8D:4B:71:F6:AE:1A:36:69:5C`,
  valid until 2029-06-23) verifies against `GlobalSign Root R46`; with it, the ISP's feeds answer 200.
