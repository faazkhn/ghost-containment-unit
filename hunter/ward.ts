// The nightly ward (command cron, no LLM): replay every stored Exorcism Certificate against the
// fixed builds and write state/ward-report.json. Exit 1 if any ghost returned or proved nothing.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { GHOST_TRAP_DIR, ghostcart, ghostchat, ghostdocs, parseCertificate, replayCertificate } from "./engine.js";

const apps: Record<string, { variants: { fixed: unknown } }> = { ghostcart, ghostdocs, ghostchat };
const dirs = [join(GHOST_TRAP_DIR, "certificates"), new URL("../certificates/", import.meta.url).pathname];
const results = [];
for (const dir of dirs.filter(existsSync)) {
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".json"))) {
    const c = parseCertificate(readFileSync(join(dir, f), "utf8"));
    if (!c.ok) { results.push({ file: f, error: c.errors.slice(0, 2).join("; ") }); continue; }
    const app = apps[c.value.app];
    if (!app) { results.push({ file: f, certificate: c.value.id, error: `unknown app ${c.value.app}` }); continue; }
    const r = await replayCertificate(c.value, app.variants.fixed as never);
    results.push({ file: f, certificate: c.value.id, app: c.value.app, invariant: c.value.invariant.id, variant: "fixed", ...r, returned: r.verdict === "fail" });
  }
}
mkdirSync(new URL("../state/", import.meta.url), { recursive: true });
writeFileSync(new URL("../state/ward-report.json", import.meta.url), JSON.stringify({ certificates: results.length, results }, null, 2));
const bad = results.filter((r) => "error" in r || r.verdict !== "pass");
console.log(`${results.length} certificate(s) re-verified on fixed builds · ${bad.length} need attention`);
if (bad.length) process.exitCode = 1;
