# ADR-0003 — the establishment is instance configuration, never a constant (moved)

- **Status:** moved 2026-08-09 to
  `docs/adr/0009-the-establishment-is-instance-configuration.md`
  in the suite repository (renumbered from gestion 0013 at the absorb), which is now the only copy.
  Still **accepted**; nothing about the decision changed.

It binds every app, not just this one, and its body is about the suite's files — so it does not
belong in a leaf repository three of the four apps cannot see. See
suite ADR-0007.
This stub stays so that anything already pointing here still arrives, and so that the number is
never reused.

**Amended 2026-12-08 (#184): where the decision lives.** The suite repository is
`APS-Conecta/gestion-aio`, whose `docs/adr/` holds the decisions that bind every app
(APS-Conecta/documentation@c2c3760 `desarrollo/gestion-aio.md:5`, `desarrollo/documentation.md:39`)
and no copy of this one or of suite ADR-0007 (APS-Conecta/gestion-aio@02cde2f `docs/adr/` holds
0001 to 0005). The documentation site states the decision as an invariant of Estadística
(APS-Conecta/documentation@c2c3760 `desarrollo/estadistica.md:29`).
