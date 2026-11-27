import { useEffect as e, useState as t } from "react";
import { createRoot as n } from "react-dom/client";
import { useNavBadge as r } from "@kirocrew/app-sdk";
import { Card as i, CardTitle as a, EmptyState as o, PageHeader as s, StatCard as c } from "@kirocrew/app-sdk/ui";
import { Fragment as l, jsx as u, jsxs as d } from "react/jsx-runtime";
// src/App.tsx
var f = "/apps/ghost-containment-unit/api/status";
function p() {
	let [n, p] = t(), [m, h] = t(), g = r();
	if (e(() => {
		fetch(f).then((e) => e.ok ? e.json() : Promise.reject(/* @__PURE__ */ Error(`status ${e.status}`))).then(p, (e) => h(e.message));
	}, []), e(() => g(n?.morningReport?.failingCells ?? 0), [n, g]), m) return /* @__PURE__ */ d(o, { children: [
		"Backend unavailable (",
		m,
		")."
	] });
	if (!n) return /* @__PURE__ */ u(o, { children: "Loading…" });
	let _ = n.morningReport, v = n.hunterVsRandom;
	return /* @__PURE__ */ d("div", { children: [
		/* @__PURE__ */ u(s, { children: "Ghost Containment Unit" }),
		/* @__PURE__ */ d(i, { children: [/* @__PURE__ */ u(a, { children: "Morning report" }), _ ? /* @__PURE__ */ d(l, { children: [
			/* @__PURE__ */ u(c, {
				label: "Runs last night",
				value: _.runs
			}),
			/* @__PURE__ */ u(c, {
				label: "Failing cells",
				value: _.failingCells
			}),
			/* @__PURE__ */ d("p", { children: [
				_.variant,
				" build · seed ",
				_.nightSeed,
				" · ghosts: ",
				_.ghosts.map((e) => `${e.id} (${e.provenance})`).join(", ")
			] }),
			/* @__PURE__ */ d("p", { children: ["Violations (from GHOST TRAP invariants): ", _.distinctViolations.join(", ") || "none"] })
		] }) : /* @__PURE__ */ u(o, { children: "No hunt has run yet. The Hunter runs nightly at 02:00." })] }),
		/* @__PURE__ */ d(i, { children: [/* @__PURE__ */ u(a, { children: "Is the Hunter self-optimising? (measured vs random, same budget)" }), v ? /* @__PURE__ */ d("table", { children: [/* @__PURE__ */ u("thead", { children: /* @__PURE__ */ d("tr", { children: [
			/* @__PURE__ */ d("th", { children: [
				"per ",
				v.budgetRuns,
				" runs, ",
				v.seeds,
				" seeds"
			] }),
			/* @__PURE__ */ u("th", { children: "random" }),
			/* @__PURE__ */ u("th", { children: "prioritised" })
		] }) }), /* @__PURE__ */ u("tbody", { children: [
			"failingCellsPer100Runs",
			"distinctViolations",
			"runsToFirstFailure"
		].map((e) => /* @__PURE__ */ d("tr", { children: [
			/* @__PURE__ */ u("td", { children: e }),
			/* @__PURE__ */ d("td", { children: [
				v.random[e].mean,
				" (",
				v.random[e].min,
				"–",
				v.random[e].max,
				")"
			] }),
			/* @__PURE__ */ d("td", { children: [
				v.prioritised[e].mean,
				" (",
				v.prioritised[e].min,
				"–",
				v.prioritised[e].max,
				")"
			] })
		] }, e)) })] }) : /* @__PURE__ */ d(o, { children: [
			"Not measured yet: run ",
			/* @__PURE__ */ u("code", { children: "npm run measure" }),
			"."
		] })] }),
		/* @__PURE__ */ d(i, { children: [/* @__PURE__ */ u(a, { children: "Active wards" }), /* @__PURE__ */ u(c, {
			label: "Certificates re-verified nightly",
			value: n.certificates
		})] })
	] });
}
function m(e) {
	n(e).render(/* @__PURE__ */ u(p, {}));
}
export { p as default, m as mount };
