// The Hunter's experiment allocation. Pure: no I/O, no clock; randomness from an injected Rng.

export interface Cell {
  app: string;
  ghostId: string;
  outageMs: number;
  offsetMs: number;
}
export interface Rng {
  next(): number;
}
export const cellKey = (c: Cell) => `${c.app}|${c.ghostId}|${c.outageMs}|${c.offsetMs}`;

export interface Allocator {
  readonly name: string;
  /** Next untested cell, given what has been observed so far. */
  next(observed: ReadonlyMap<string, boolean>): Cell | undefined;
}

function shuffle<T>(xs: T[], rng: Rng): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Baseline: uniform random allocation over the cell space, without replacement. */
export function randomAllocator(space: Cell[], rng: Rng): Allocator {
  const order = shuffle(space, rng);
  let i = 0;
  return { name: "random", next: () => order[i++] };
}

/**
 * Prioritised: (1) re-check cells that failed on a previous night, (2) the untested neighbours of
 * any failure seen (failures cluster: a breaking point is a region, not a point), (3) otherwise
 * never-tested cells in shuffled order, alternating apps so a recently changed app is not starved.
 * It uses no knowledge of where the planted bugs are.
 */
export function prioritisedAllocator(space: Cell[], rng: Rng, opts: { priorFailures?: Iterable<string>; changedApps?: string[] } = {}): Allocator {
  const byKey = new Map(space.map((c) => [cellKey(c), c]));
  const outages = [...new Set(space.map((c) => c.outageMs))].sort((a, b) => a - b);
  const offsets = [...new Set(space.map((c) => c.offsetMs))].sort((a, b) => a - b);
  const frontier: string[] = [...(opts.priorFailures ?? [])].filter((k) => byKey.has(k));
  const changed = new Set(opts.changedApps ?? []);
  const groups = new Map<string, Cell[]>();
  for (const c of shuffle(space, rng)) {
    const g = groups.get(c.app) ?? [];
    g.push(c);
    groups.set(c.app, g);
  }
  const apps = [...groups.keys()].sort((a, b) => Number(changed.has(b)) - Number(changed.has(a)) || a.localeCompare(b));
  let turn = 0;
  const seenFailures = new Set<string>();
  const neighbours = (c: Cell): string[] => {
    const oi = outages.indexOf(c.outageMs);
    const fi = offsets.indexOf(c.offsetMs);
    const out: Cell[] = [];
    for (const [d1, d2] of [[0, -1], [0, 1], [-1, 0], [1, 0]] as const) {
      const o = outages[oi + d1];
      const f = offsets[fi + d2];
      if (o !== undefined && f !== undefined) out.push({ ...c, outageMs: o, offsetMs: f });
    }
    return out.map(cellKey).filter((k) => byKey.has(k));
  };
  return {
    name: "prioritised",
    next(observed) {
      for (const [k, failed] of observed) {
        if (failed && !seenFailures.has(k)) {
          seenFailures.add(k);
          frontier.push(...neighbours(byKey.get(k)!));
        }
      }
      while (frontier.length) {
        const k = frontier.shift()!;
        if (!observed.has(k)) return byKey.get(k);
      }
      for (let tries = 0; tries < apps.length; tries++) {
        const g = groups.get(apps[turn++ % apps.length]!)!;
        while (g.length && observed.has(cellKey(g[0]!))) g.shift();
        if (g.length) return g.shift();
      }
      return undefined;
    },
  };
}

export interface HuntResult {
  strategy: string;
  runs: number;
  failingCells: number;
  distinctViolations: string[];
  runsToFirstFailure: number | null;
}

/** Spend `budget` runs; `evaluate` returns the invariant ids a cell violates (empty = pass). */
export async function hunt(alloc: Allocator, budget: number, evaluate: (c: Cell) => Promise<string[]>): Promise<HuntResult> {
  const observed = new Map<string, boolean>();
  const violations = new Set<string>();
  let failingCells = 0;
  let first: number | null = null;
  for (let run = 1; run <= budget; run++) {
    const c = alloc.next(observed);
    if (!c) break;
    const ids = await evaluate(c);
    observed.set(cellKey(c), ids.length > 0);
    if (ids.length) {
      failingCells++;
      first ??= run;
      ids.forEach((id) => violations.add(`${c.app}:${id}`));
    }
  }
  return { strategy: alloc.name, runs: observed.size, failingCells, distinctViolations: [...violations].sort(), runsToFirstFailure: first };
}
