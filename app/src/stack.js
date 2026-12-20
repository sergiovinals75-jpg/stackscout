// Ejecución del plan: búsquedas en GitHub, puntuación de candidatos y combinación (combo).

import { searchRepositories } from "./github.js";

const ROLE_CONCURRENCY = 2;
const CANDIDATES_PER_ROLE = 4;
const PER_PAGE = 7;

function keywordHit(hay, kw) {
  const k = kw.toLowerCase();
  if (k.length <= 3) {
    const re = new RegExp(`(^|[^a-z0-9])${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`);
    return re.test(hay);
  }
  return hay.includes(k);
}

export function scoreCandidate(repo, role) {
  const stars = repo.stargazers_count || 0;
  let score = Math.log10(stars + 1) * 22;
  const reasons = [];

  if (stars >= 5000) reasons.push("Muy popular");
  else if (stars >= 500) reasons.push("Popular");

  if (repo.archived) score -= 30;
  if (!repo.language) score -= 12;
  if (!repo.language && !repo.license) score -= 15;
  // algunos roles prefieren un ecosistema concreto (p. ej. modelos de IA en Python)
  if (role.languages?.length) {
    const lang = (repo.language || "").toLowerCase();
    if (role.languages.some((l) => l.toLowerCase() === lang)) score += 10;
    else score -= 10;
  }

  const pushedMs = Date.parse(repo.pushed_at || "");
  if (pushedMs) {
    const days = (Date.now() - pushedMs) / 864e5;
    if (days <= 180) { score += 12; reasons.push("Activo"); }
    else if (days <= 400) { score += 6; reasons.push("Reciente");
    } else score -= 4;
  }

  if (repo.license) { score += 3; reasons.push(repo.license === "NOASSERTION" ? "Licencia propia" : repo.license); }
  if (repo.description) score += 2;

  const hay = `${repo.full_name} ${repo.description} ${(repo.topics || []).join(" ")}`.toLowerCase();
  const nameHay = repo.full_name.toLowerCase();
  let hits = 0, nameHits = 0;
  for (const kw of role.keywords || []) {
    if (keywordHit(hay, kw)) hits++;
    if (keywordHit(nameHay, kw)) nameHits++;
  }
  // la relevancia pesa más que las estrellas: una pieza poco relacionada no debe ganar por ser popular
  score += Math.min(hits, 4) * 8 + Math.min(nameHits, 3) * 6;
  if (hits === 0) score -= 30;
  if (hits > 0) reasons.push(`Encaja en ${Math.min(hits, 4)} término${hits > 1 ? "s" : ""}`);
  if (repo.language) reasons.push(repo.language);
  if (repo.fork) score -= 8;

  return { score: Math.round(score * 10) / 10, reasons: [...new Set(reasons)].slice(0, 5) };
}

async function findCandidates(role) {
  const pools = [];
  const queries = [role.queries[0], ...(role.queries.slice(1))];
  for (let i = 0; i < queries.length; i++) {
    const items = await searchRepositories(queries[i], { perPage: PER_PAGE });
    pools.push(...items);
    if (pools.length >= 3 && i === 0) break; // con la primera consulta basta si hay resultados
  }
  const byRepo = new Map();
  for (const repo of pools) {
    const key = repo.full_name.toLowerCase();
    if (!byRepo.has(key) || byRepo.get(key).stargazers_count < repo.stargazers_count) byRepo.set(key, repo);
  }
  const scored = [...byRepo.values()].map((repo) => ({ repo, ...scoreCandidate(repo, role) }));
  const usable = scored.filter((c) => !c.repo.archived);
  const list = (usable.length ? usable : scored).sort((a, b) => b.score - a.score);
  return list.slice(0, CANDIDATES_PER_ROLE);
}

export async function runPlan(plan, { onUpdate } = {}) {
  const results = plan.roles.map((role) => ({ role, status: "pending", candidates: [], error: null }));
  let next = 0;
  let fatalError = null;

  const worker = async () => {
    while (next < results.length) {
      const idx = next++;
      const entry = results[idx];
      if (fatalError) {
        entry.status = "error";
        entry.error = fatalError;
        onUpdate?.(results.slice());
        continue;
      }
      entry.status = "loading";
      onUpdate?.(results.slice());
      try {
        entry.candidates = await findCandidates(entry.role);
        entry.status = "done";
      } catch (err) {
        entry.status = "error";
        entry.error = err;
        if (err?.reason === "rate_limit" || err?.reason === "token_invalid" || err?.reason === "fetch_failed") {
          fatalError = err;
        }
      }
      onUpdate?.(results.slice());
    }
  };

  await Promise.all(Array.from({ length: ROLE_CONCURRENCY }, () => worker()));
  return results;
}

// Elige una recomendación por rol evitando repetir el mismo repo en dos roles.
export function pickInitialSelection(results) {
  const used = new Set();
  return results.map((r) => {
    if (r.status !== "done" || !r.candidates.length) return -1;
    let idx = r.candidates.findIndex((c) => !used.has(c.repo.full_name.toLowerCase()));
    if (idx === -1) idx = 0;
    used.add(r.candidates[idx].repo.full_name.toLowerCase());
    return idx;
  });
}

export function selectedCombo(results, selection) {
  const picks = [];
  results?.forEach((r, i) => {
    const idx = selection?.[i] ?? -1;
    if (r.status === "done" && idx >= 0 && r.candidates[idx]) picks.push({ role: r.role, candidate: r.candidates[idx] });
  });
  return picks;
}
