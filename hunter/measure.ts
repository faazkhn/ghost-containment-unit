// "Self-optimising", measured: the Hunter's prioritised allocation vs random allocation on the same
// budget, over many seeds, against the vulnerable HauntBench apps. Writes results/hunter-vs-random.json.
// Publish whatever this says. If prioritisation does not win, the dashboard says so.
import { writeFileSync } from "node:fs";
import { DEFAULT_GRID, ghostcart, ghostdocs, hash32, loadSpecimens, makeRng, outageImpairment, runUniverses, type BenchApp } from "./engine.js";
import { cellKey, hunt, prioritisedAllocator, randomAllocator, type Cell, type HuntResult } from "./strategy.js";

const BUDGET = Number(process.env.BUDGET ?? 100);
const SEEDS = Number(process.env.SEEDS ?? 30);
const apps: Record<string, BenchApp> = { ghostcart, ghostdocs };
const ghosts = loadSpecimens();
const space: Cell[] = Object.keys(apps).flatMap((app) =>
  Object.keys(ghosts).flatMap((ghostId) => DEFAULT_GRID.outageMs.flatMap((outageMs) => DEFAULT_GRID.offsetMs.map((offsetMs) => ({ app, ghostId, outageMs, offsetMs })))),
);

// One fixed run seed per cell, so both strategies see the same ground truth.
const cache = new Map<string, string[]>();
async function evaluate(c: Cell): Promise<string[]> {
  const k = cellKey(c);
  const hit = cache.get(k);
  if (hit) return hit;
  const app = apps[c.app]!;
  const imp = outageImpairment(ghosts[c.ghostId]!, app.sweepAnchor, c.offsetMs, { durationMs: c.outageMs, ...(app.sweepClients ? { clients: app.sweepClients } : {}) });
  const u = await runUniverses(app.variants.vulnerable, app.journeys[app.defaultJourney]!, [imp], { seed: hash32(k, 1), ghosts });
  const ids = u.haunted.failedInvariantIds;
  cache.set(k, ids);
  return ids;
}

const rows: { seed: number; random: HuntResult; prioritised: HuntResult }[] = [];
for (let s = 1; s <= SEEDS; s++) {
  const random = await hunt(randomAllocator(space, makeRng(s).fork("random")), BUDGET, evaluate);
  const prioritised = await hunt(prioritisedAllocator(space, makeRng(s).fork("prioritised")), BUDGET, evaluate);
  rows.push({ seed: s, random, prioritised });
}
const stat = (xs: number[]) => ({ mean: Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10, min: Math.min(...xs), max: Math.max(...xs) });
const per100 = (r: HuntResult) => (r.failingCells / r.runs) * 100;
const firsts = (k: "random" | "prioritised") => rows.map((r) => r[k].runsToFirstFailure ?? BUDGET + 1);
const summary = {
  question: "Distinct failing cells found per 100 runs: prioritised Hunter vs random allocation, same budget",
  budgetRuns: BUDGET,
  seeds: SEEDS,
  cellSpace: space.length,
  ghosts: Object.values(ghosts).map((g) => ({ id: g.id, provenance: g.provenance.kind })),
  target: "HauntBench vulnerable variants (planted, disclosed bugs)",
  random: { failingCellsPer100Runs: stat(rows.map((r) => per100(r.random))), runsToFirstFailure: stat(firsts("random")), distinctViolations: stat(rows.map((r) => r.random.distinctViolations.length)) },
  prioritised: { failingCellsPer100Runs: stat(rows.map((r) => per100(r.prioritised))), runsToFirstFailure: stat(firsts("prioritised")), distinctViolations: stat(rows.map((r) => r.prioritised.distinctViolations.length)) },
  prioritisedWonSeeds: rows.filter((r) => r.prioritised.failingCells > r.random.failingCells).length,
  tiedSeeds: rows.filter((r) => r.prioritised.failingCells === r.random.failingCells).length,
};
writeFileSync(new URL("../results/hunter-vs-random.json", import.meta.url), JSON.stringify({ summary, rows }, null, 2) + "\n");
console.log(JSON.stringify(summary, null, 2));
