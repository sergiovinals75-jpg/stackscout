// Estructura de búsqueda de repositorios de star-history (extraída con REA del bundle público):
// - normalización de entrada (URL de GitHub, owner/repo, nombre suelto -> nombre/nombre)
// - scoring difuso por subsecuencia + bonus por caracteres consecutivos
// - top 8, navegación con teclado y fila "no indexado"

const GH_URL_RE = /github\.com\/(\S*?\/\S*)/;

export function normalizeRepoInput(raw) {
  let t = String(raw ?? "").trim();
  if (!t) return "";
  const hash = t.indexOf("#");
  if (hash !== -1) t = t.slice(0, hash);
  const m = t.match(GH_URL_RE);
  if (m && m[1]) t = m[1];
  const parts = t.split("/").filter(Boolean);
  if (parts.length === 0) return "";
  const repo = parts.length === 1 ? `${parts[0]}/${parts[0]}` : `${parts[0]}/${parts[1]}`;
  return repo.trim().toLowerCase();
}

export function parseRepoRef(raw) {
  const t = normalizeRepoInput(raw);
  const slash = t.indexOf("/");
  return slash === -1
    ? { owner: t, repo: "" }
    : { owner: t.slice(0, slash), repo: t.slice(slash + 1) };
}

export function isValidRepo(repo) {
  return /^[a-z0-9_.-]+\/[a-z0-9_.-]+$/i.test(repo) && repo.length <= 140;
}

// XL() de star-history: score de subsecuencia con bonus por racha consecutiva
export function fuzzyScore(name, query) {
  const lower = String(name).toLowerCase();
  const q = String(query).toLowerCase();
  const indices = [];
  let from = 0, run = 0, maxRun = 0;
  for (let k = 0; k < q.length; k++) {
    const p = lower.indexOf(q[k], from);
    if (p === -1) return null;
    run = indices.length > 0 && p === indices[indices.length - 1] + 1 ? run + 1 : 1;
    maxRun = Math.max(maxRun, run);
    indices.push(p);
    from = p + 1;
  }
  const score = maxRun * 100 - indices[0] * 10 - (indices[indices.length - 1] - indices[0]) - lower.length * 0.1;
  return { indices, score };
}

export function searchLocalIndex(index, rawInput, limit = 8) {
  const query = String(rawInput ?? "").trim().toLowerCase();
  if (!query) return [];
  const matches = [];
  for (const entry of index) {
    const m = fuzzyScore(entry.name, query);
    if (m) matches.push({ ...entry, ...m });
  }
  matches.sort((a, b) => b.score - a.score);
  return matches.slice(0, limit);
}

export function notIndexedCandidate(index, rawInput, suggestions) {
  if (!String(rawInput ?? "").includes("/")) return null;
  const repo = normalizeRepoInput(rawInput);
  if (!isValidRepo(repo)) return null;
  const known = suggestions.some((s) => s.name.toLowerCase() === repo);
  if (known) return null;
  if (index.some((e) => e.name.toLowerCase() === repo)) return null;
  return repo;
}

export function splitRepoList(text) {
  return String(text ?? "")
    .split(",")
    .map((part) => normalizeRepoInput(part))
    .filter(Boolean);
}
