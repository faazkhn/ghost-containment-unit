// The crew does not reimplement GHOST TRAP: it loads the engine from a GHOST TRAP checkout.
// Found via $GHOST_TRAP_DIR, else ~/.config/ghost-containment-unit/ghost-trap-dir, else a sibling
// checkout (…/ghost-trap next to this repo). Crew installs apps into ~/.kiro/crew/apps/, so a
// sibling path alone is not enough there.
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type * as Engine from "../../ghost-trap/packages/engine/src/index.ts";

const cfg = join(homedir(), ".config", "ghost-containment-unit", "ghost-trap-dir");
export const GHOST_TRAP_DIR =
  process.env.GHOST_TRAP_DIR ?? (existsSync(cfg) ? readFileSync(cfg, "utf8").trim() : fileURLToPath(new URL("../../ghost-trap/", import.meta.url)));
if (!existsSync(join(GHOST_TRAP_DIR, "packages/engine/src/index.ts"))) {
  throw new Error(`GHOST TRAP checkout not found at ${GHOST_TRAP_DIR}. Set GHOST_TRAP_DIR or write its path to ${cfg}.`);
}
const load = (p: string) => import(join(GHOST_TRAP_DIR, p));
const engine: typeof Engine = await load("packages/engine/src/index.ts");
export const { DEFAULT_GRID, hash32, makeRng, outageImpairment, runUniverses, parseCertificate, replayCertificate } = engine;
export type BenchApp = Engine.BenchApp;
export const { ghostcart } = await load("hauntbench/apps/ghostcart/src/index.ts");
export const { ghostdocs } = await load("hauntbench/apps/ghostdocs/src/index.ts");
export const { ghostchat } = await load("hauntbench/apps/ghostchat/src/index.ts");
export const { loadSpecimens } = await load("hauntbench/src/specimens.ts");
