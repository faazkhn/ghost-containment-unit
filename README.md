# 👻 Ghost Containment Unit — a Kiro Crew app for GHOST TRAP

Autonomous resilience operations. Separate repository, as required for the Kiroween 2026
"Best Kiro Crew App" prize. Uses the GHOST TRAP engine and CLI.

## What it does
A crew of always-on Kiro bots that keep your app haunted-tested while you sleep:

| Crew member (ghost avatar) | Job |
|---|---|
| **The Hunter** | Nightly cron: picks which (journey × ghost × anchor) cells to test, prioritising recently changed code, past failures and never-tested cells |
| **The Medium** | Investigates a new failure: shrinks it, reads the certificate, proposes a hypothesis |
| **The Exorcist** | Opens a reviewable PR with a fix + the exported regression test (never auto-deploys) |
| **The Warden** | Re-runs every stored certificate against `main`; exits red if a ghost returns |

## Self-optimising (measured, not claimed)
`npm run measure` compares the Hunter's prioritised allocation with random allocation on the same
budget. Both get 100 haunted runs per night, over 30 seeds, on a space of 1,134 cells: 2 HauntBench
apps × 3 ghosts × the default 9 × 21 threshold grid. Each cell's run seed is fixed, so both
strategies see the same ground truth. The current result (`results/hunter-vs-random.json`; ghosts are
**synthetic**; targets are the **vulnerable** HauntBench builds with planted, disclosed bugs):

| per 100 runs (mean, min–max over 30 seeds) | random | prioritised |
|---|---|---|
| failing cells found | 16.0 (9–24) | **59.8 (37–73)** |
| distinct (app, invariant) violations found | **3.0 (3–3)** | 2.2 (1–3) |
| runs until the first failure | 7.3 (1–29) | 6.5 (1–20) |

Honest reading: prioritisation maps a breaking region about 3.7× faster, and it won on failing cells
in all 30 seeds. But it finds **fewer distinct violations** than random, because it digs into the
first cluster it finds and under-explores the other app. On the "distinct violations per 100 runs"
metric, **random wins**. Fixing that (for example, reserving part of the budget for exploration) is
open work, and the dashboard shows both numbers.

## Dashboard
Contained ghosts · open hauntings · active wards · each bot's current task · a "morning report"
of what was found overnight. Built with `@kirocrew/app-sdk` dashboard hooks.

## Build notes (checked against kiro.dev/docs/crew/apps, 2026-11-27)
- Dashboard UI: TypeScript/React with `@kirocrew/app-sdk` hooks (`useAppApi`, `useAppEvents`,
  `useNotify`, `useNavBadge`) and `@kirocrew/app-sdk/ui` components.
- Scheduling: Crew cron jobs (`addCron`, `pauseCron`, `resumeCron`).
- Agents: install agent configs (`installAgentConfig`) for Hunter / Medium / Exorcist / Warden.
- MCP: register the `ghost-trap` MCP server via `registerAppMcp`.
- Manifest: `app.json` — check the Manifest reference page for the full schema before writing it.
- Install locally through the Crew Gateway (`POST /api/apps/install`) for development.

## License
MIT

## Layout
```
app.json                  manifest (documented fields only)
agents/*.json             Hunter, Medium, Exorcist, Warden (name, model, description, prompt, tools)
hunter/strategy.ts        allocation: random baseline and prioritised (pure, tested)
hunter/measure.ts         prioritised vs random, same budget → results/hunter-vs-random.json
hunter/hunt.ts            the nightly hunt → state/morning-report.json (cron: nightly-hunt)
backend/server.mjs        /status for the dashboard (serves only files written by real runs)
ui/                       dashboard page (Vite library build → ui/dist/index.mjs)
```
The crew imports the GHOST TRAP engine and runs its MCP server from a GHOST TRAP checkout; it does not
reimplement the engine. Tell it where that checkout is (Kiro Crew copies apps to `~/.kiro/crew/apps/`):

```bash
mkdir -p ~/.config/ghost-containment-unit && echo /path/to/ghost-trap > ~/.config/ghost-containment-unit/ghost-trap-dir
# or export GHOST_TRAP_DIR=/path/to/ghost-trap; a sibling checkout (../ghost-trap) also works for local runs
```

```bash
npm install && npm test         # allocation tests
npm run measure                 # the self-optimising measurement
NIGHT=1 npm run hunt            # one nightly hunt against the vulnerable HauntBench builds
cd ui && npm install && npm run build
curl -X POST http://localhost:5476/api/apps/install -H 'Content-Type: application/json' -d '{"source": "./ghost-containment-unit"}'
```

## Not yet verified inside Kiro Crew (the docs leave these open)
- How a UI bundle exposes its page: the docs show a default-exported component *and* a
  `mountFunction` (default `mount`). `ui/src/App.tsx` exports both.
- How a `type: "node"` backend is launched, and how relative `mcpServers.args` paths resolve.
- Whether agent JSON can carry `mcpServers` (here the MCP server is declared at app level).
- Which Node package exports `installAgentConfig` / `registerAppMcp` / `addCron`. The docs say
  there is no published TypeScript client, so this app relies on manifest-declared `agents`,
  `crons` and `mcpServers` (`resources: "gateway"`, the default) instead of calling them.
- The Exorcist's PR flow has not been exercised against a real repository yet.
