import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { useNavBadge } from "@kirocrew/app-sdk";
import { Card, CardTitle, EmptyState, PageHeader, StatCard } from "@kirocrew/app-sdk/ui";

// Every number here comes from files written by real runs (state/, results/). No placeholders.
interface Stat { mean: number; min: number; max: number }
interface Status {
  morningReport: null | { variant: string; nightSeed: number; runs: number; failingCells: number; distinctViolations: string[]; ghosts: { id: string; provenance: string }[] };
  hunterVsRandom: null | { budgetRuns: number; seeds: number; prioritisedWonSeeds: number; random: Record<string, Stat>; prioritised: Record<string, Stat> };
  certificates: number;
}

const API = "/apps/ghost-containment-unit/api/status";

export default function GhostContainmentDashboard() {
  const [s, setS] = useState<Status>();
  const [error, setError] = useState<string>();
  const badge = useNavBadge();
  useEffect(() => {
    fetch(API).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`status ${r.status}`)))).then(setS, (e: Error) => setError(e.message));
  }, []);
  useEffect(() => badge(s?.morningReport?.failingCells ?? 0), [s, badge]);
  if (error) return <EmptyState>Backend unavailable ({error}).</EmptyState>;
  if (!s) return <EmptyState>Loading…</EmptyState>;
  const m = s.morningReport;
  const h = s.hunterVsRandom;
  return (
    <div>
      <PageHeader>Ghost Containment Unit</PageHeader>
      <Card>
        <CardTitle>Morning report</CardTitle>
        {!m ? <EmptyState>No hunt has run yet. The Hunter runs nightly at 02:00.</EmptyState> : (
          <>
            <StatCard label="Runs last night" value={m.runs} />
            <StatCard label="Failing cells" value={m.failingCells} />
            <p>{m.variant} build · seed {m.nightSeed} · ghosts: {m.ghosts.map((g) => `${g.id} (${g.provenance})`).join(", ")}</p>
            <p>Violations (from GHOST TRAP invariants): {m.distinctViolations.join(", ") || "none"}</p>
          </>
        )}
      </Card>
      <Card>
        <CardTitle>Is the Hunter self-optimising? (measured vs random, same budget)</CardTitle>
        {!h ? <EmptyState>Not measured yet: run <code>npm run measure</code>.</EmptyState> : (
          <table>
            <thead><tr><th>per {h.budgetRuns} runs, {h.seeds} seeds</th><th>random</th><th>prioritised</th></tr></thead>
            <tbody>
              {(["failingCellsPer100Runs", "distinctViolations", "runsToFirstFailure"] as const).map((k) => (
                <tr key={k}><td>{k}</td><td>{h.random[k]!.mean} ({h.random[k]!.min}–{h.random[k]!.max})</td><td>{h.prioritised[k]!.mean} ({h.prioritised[k]!.min}–{h.prioritised[k]!.max})</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      <Card>
        <CardTitle>Active wards</CardTitle>
        <StatCard label="Certificates re-verified nightly" value={s.certificates} />
      </Card>
    </div>
  );
}

// The docs show a default-exported component and also a `mountFunction` (default "mount"); export both.
export function mount(el: HTMLElement) {
  createRoot(el).render(<GhostContainmentDashboard />);
}
