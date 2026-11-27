import { describe, expect, it } from "vitest";
import { cellKey, hunt, prioritisedAllocator, randomAllocator, type Cell } from "./strategy.js";

const rng = (seed: number) => {
  let a = seed >>> 0;
  return { next: () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296) };
};
const space: Cell[] = ["a", "b"].flatMap((app) => [100, 200, 400].flatMap((outageMs) => [-100, 0, 100, 200].map((offsetMs) => ({ app, ghostId: "g", outageMs, offsetMs }))));
// Ground truth for the test: app "a" breaks at offset 0..100 (a region, like a real threshold map).
const truth = async (c: Cell) => (c.app === "a" && c.offsetMs >= 0 && c.offsetMs <= 100 ? ["inv"] : []);

describe("hunter allocation", () => {
  it.each([randomAllocator, prioritisedAllocator])("%o never tests a cell twice and stops at the space size", async (make) => {
    const tested: string[] = [];
    const r = await hunt(make(space, rng(1)), 1000, async (c) => (tested.push(cellKey(c)), truth(c)));
    expect(new Set(tested).size).toBe(tested.length);
    expect(r.runs).toBe(space.length);
    expect(r.failingCells).toBe(6);
  });

  it("prioritised explores the neighbours of a failure first", async () => {
    const seq: Cell[] = [];
    await hunt(prioritisedAllocator(space, rng(3)), space.length, async (c) => (seq.push(c), truth(c)));
    const firstFail = seq.findIndex((c) => c.app === "a" && c.offsetMs >= 0 && c.offsetMs <= 100);
    const next = seq[firstFail + 1]!;
    const f = seq[firstFail]!;
    expect(next.app).toBe(f.app);
    expect(Math.abs(next.offsetMs - f.offsetMs) + Math.abs(next.outageMs - f.outageMs) > 0).toBe(true);
  });

  it("re-checks prior failures first", async () => {
    const prior = cellKey({ app: "b", ghostId: "g", outageMs: 400, offsetMs: 200 });
    const seq: string[] = [];
    await hunt(prioritisedAllocator(space, rng(5), { priorFailures: [prior] }), 1, async (c) => (seq.push(cellKey(c)), []));
    expect(seq).toEqual([prior]);
  });
});
