---
inclusion: always
---

# Ghost Containment Unit (Kiro Crew app)

Companion to GHOST TRAP (separate repo). Always-on crew: Hunter (prioritised nightly hauntings),
Medium (investigation + shrinking), Exorcist (reviewable fix PRs with regression tests, never
auto-deploy), Warden (re-verify every certificate on main).

Rules:
- Verdicts come only from GHOST TRAP's deterministic invariants, never from model output.
- The "self-optimising" claim is shown only as a measured comparison against a random baseline.
- Follow the Kiro Crew App SDK docs (app.json manifest, @kirocrew/app-sdk hooks, cron jobs,
  installAgentConfig, registerAppMcp). Check the Manifest reference before writing app.json.
