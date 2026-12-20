// Comprueba la calidad de un plan (necesidad) usando las mismas funciones que la app.
// Uso: node scripts/plan-check.mjs "Necesito crear mi propio bufete de abogados"
import { buildSearchPlan } from "../app/src/domains.js";
import { runPlan, pickInitialSelection, selectedCombo } from "../app/src/stack.js";

const text = process.argv[2] || "Necesito crear mi propio bufete de abogados";
const plan = buildSearchPlan(text);
console.log(`Plan: ${plan.title} (${plan.roles.length} piezas)`);
const results = await runPlan(plan);
const selection = pickInitialSelection(results);
for (const [i, r] of results.entries()) {
  const sel = selection[i];
  const c = r.candidates[sel];
  console.log(`- ${r.role.label}: ${r.status}${c ? ` → ${c.repo.full_name} ★${c.repo.stargazers_count} (${c.repo.license || "sin licencia"}, ${c.repo.language || "?"})` : ""}${r.error ? ` [${r.error.reason}]` : ""}`);
  if (r.candidates.length > 1) console.log(`    alternativas: ${r.candidates.filter((_, j) => j !== sel).map((x) => `${x.repo.full_name} ★${x.repo.stargazers_count}`).join(" | ")}`);
}
console.log("Combo:", selectedCombo(results, selection).map((p) => p.candidate.repo.full_name).join(", "));
