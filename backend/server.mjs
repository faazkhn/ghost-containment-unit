// Minimal status backend for the dashboard. Serves only files produced by real runs; when a file
// does not exist the field is null and the dashboard shows an empty state.
import { createServer } from "node:http";
import { existsSync, readFileSync, readdirSync } from "node:fs";

const read = (p) => { const u = new URL(p, import.meta.url); return existsSync(u) ? JSON.parse(readFileSync(u, "utf8")) : null; };
const port = Number(process.env.PORT ?? 0);
createServer((req, res) => {
  const path = new URL(req.url, "http://x").pathname.replace(/^\/apps\/ghost-containment-unit\/api/, "");
  if (path === "/health") return res.writeHead(200).end("ok");
  if (path === "/status" || path === "/api/status") {
    const certDir = new URL("../certificates/", import.meta.url);
    const certificates = existsSync(certDir) ? readdirSync(certDir).filter((f) => f.endsWith(".json")).length : 0;
    return res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({
      morningReport: read("../state/morning-report.json"),
      hunterVsRandom: read("../results/hunter-vs-random.json")?.summary ?? null,
      certificates,
    }));
  }
  res.writeHead(404).end();
}).listen(port, "127.0.0.1", function () { console.log(`ghost-containment-unit backend on ${this.address().port}`); });
