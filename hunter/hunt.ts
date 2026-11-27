// The nightly hunt (run by the Hunter agent via cron): prioritised allocation on a fixed budget
// against a build, then a morning report. Verdicts come from GHOST TRAP invariants only.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { DEFAULT_GRID, ghostcart, ghostdocs, hash32, loadSpecimens, makeRng, outageImpairment, runUniverses, type BenchApp } from "./engine.js";
import { cellKey, hunt, prioritisedAllocator, type Cell } from "./strategy.js";

const variant = (process.env.VARIANT ?? "vulnerable") as "vulnerable" | "fixed";
const budget = Number(process.env.BUDGET ?? 100);
const apps: Record<string, BenchApp> = { ghostcart, ghostdocs };
const ghosts = loadSpecimens();
const space: Cell[] = Object.keys(apps).flatMap((app) => Object.keys(ghosts).flatMap((ghostId) => DEFAULT_GRID.outageMs.flatMap((outageMs) => DEFAULT_GRID.offsetMs.map((offsetMs) => ({ app, ghostId, outageMs, offsetMs })))));
const STATE = new URL("../state/", import.meta.url);
mkdirSync(STATE, { recursive: true });
const histFile = new URL("history.json", STATE);
const history: { failures: string[] } = existsSync(histFile) ? JSON.parse(readFileSync(histFile, "utf8")) : { failures: [] };
const night = Number(process.env.NIGHT ?? Math.floor(Math.random() * 1e9)); // the seed is recorded in the report
const found: { cell: Cell; invariants: string[] }[] = [];

const r = await hunt(prioritisedAllocator(space, makeRng(night), { priorFailures: history.failures }), budget, async (c) => {
  const app = apps[c.app]!;
  const imp = outageImpairment(ghosts[c.ghostId]!, app.sweepAnchor, c.offsetMs, { durationMs: c.outageMs, ...(app.sweepClients ? { clients: app.sweepClients } : {}) });
  const u = await runUniverses(app.variants[variant], app.journeys[app.defaultJourney]!, [imp], { seed: hash32(cellKey(c), 1), ghosts });
  if (u.haunted.failedInvariantIds.length) found.push({ cell: c, invariants: u.haunted.failedInvariantIds });
  return u.haunted.failedInvariantIds;
});
writeFileSync(histFile, JSON.stringify({ failures: [...new Set([...history.failures, ...found.map((f) => cellKey(f.cell))])] }, null, 2));
writeFileSync(new URL("morning-report.json", STATE), JSON.stringify({ variant, nightSeed: night, ...r, found, ghosts: Object.values(ghosts).map((g) => ({ id: g.id, provenance: g.provenance.kind })) }, null, 2));
console.log(`${variant}: ${r.runs} runs · ${r.failingCells} failing cells · ${r.distinctViolations.join(", ") || "no violations"} · seed ${night}`);
