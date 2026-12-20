// Cliente de GitHub API. Replica la estructura de star-history:
// - GET /repos/{repo}
// - GET /repos/{repo}/stargazers/history?page=N (buckets semanales + Link header)
// - reintentos (2) y espera 300ms*(n+1) ante 401/403/404/429 en páginas de historial
// - clasificación de errores (token_required, rate_limit, forbidden, not_found, legal...)
// - caché local por TTL + LRU de historiales

const API = "https://api.github.com";
const TOKEN_KEY = "ss.token";
const LS_PREFIX = "ss.cache.";
const TTL = { search: 12 * 3600e3, repo: 6 * 3600e3, history: 24 * 3600e3 };
const BATCH_SIZE = 5; // páginas en paralelo, igual que star-history (ug = 5)
const MAX_RETRIES = 2;

const mem = new Map();

export class GitHubError extends Error {
  constructor(message, { status = 0, reason = "unknown", resetAt = null, repo = null } = {}) {
    super(message);
    this.name = "GitHubError";
    this.status = status;
    this.reason = reason;
    this.resetAt = resetAt;
    this.repo = repo;
  }
}

export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; }
}
export function setToken(token) {
  try {
    const t = (token || "").trim();
    if (t) localStorage.setItem(TOKEN_KEY, t);
    else localStorage.removeItem(TOKEN_KEY);
  } catch { /* almacenamiento no disponible */ }
}

function cacheGet(key, ttl) {
  const k = LS_PREFIX + key;
  const hit = mem.get(k);
  if (hit && Date.now() - hit.t <= ttl) return hit.v;
  try {
    const raw = localStorage.getItem(k);
    if (!raw) return undefined;
    const entry = JSON.parse(raw);
    if (Date.now() - entry.t <= ttl) { mem.set(k, entry); return entry.v; }
  } catch { /* caché corrupta */ }
  return undefined;
}

function cacheSet(key, value) {
  const k = LS_PREFIX + key;
  const entry = { t: Date.now(), v: value };
  mem.set(k, entry);
  try { localStorage.setItem(k, JSON.stringify(entry)); }
  catch {
    // cuota llena: purge oldest ss.cache.* entries not in memory
    try {
      for (const name of Object.keys(localStorage)) {
        if (name.startsWith(LS_PREFIX) && !mem.has(name)) localStorage.removeItem(name);
      }
      localStorage.setItem(k, JSON.stringify(entry));
    } catch { /* ignorar */ }
  }
}

export function normalizeRepoItem(item) {
  return {
    id: item.id,
    full_name: item.full_name,
    name: item.name,
    owner: { login: item.owner?.login || item.full_name?.split("/")[0] || "", avatar_url: item.owner?.avatar_url || "" },
    html_url: item.html_url || `https://github.com/${item.full_name}`,
    description: item.description || "",
    stargazers_count: item.stargazers_count || 0,
    forks_count: item.forks_count || 0,
    open_issues_count: item.open_issues_count || 0,
    language: item.language || null,
    license: item.license?.spdx_id || null,
    topics: Array.isArray(item.topics) ? item.topics.slice(0, 12) : [],
    pushed_at: item.pushed_at || null,
    updated_at: item.updated_at || null,
    created_at: item.created_at || null,
    archived: !!item.archived,
    fork: !!item.fork,
    homepage: item.homepage || "",
  };
}

function classify(status, data, headers) {
  if (status === 451) return "legal";
  if (status === 404) return "not_found";
  if (status === 401) return "token_invalid";
  if (status === 403 || status === 429) {
    const msg = data?.message || "";
    const remaining = headers.get("x-ratelimit-remaining");
    const retryAfter = headers.get("retry-after");
    return status === 429 || /rate limit/i.test(msg) || remaining === "0" || retryAfter !== null
      ? "rate_limit"
      : "forbidden";
  }
  if (status === 0) return "fetch_failed";
  return "unknown";
}

function messageFor(status, reason, data) {
  switch (reason) {
    case "legal": return "Repositorio no disponible por una solicitud legal.";
    case "not_found": return "Repositorio no encontrado.";
    case "token_invalid": return "El token de GitHub no es válido o ha caducado.";
    case "rate_limit": return "Límite de peticiones de GitHub alcanzado.";
    case "forbidden": return "GitHub denegó el acceso a este recurso.";
    case "fetch_failed": return "No se pudo conectar con GitHub.";
    default: return `GitHub respondió ${status}${data?.message ? `: ${data.message}` : ""}`;
  }
}

async function ghFetch(path, { token = getToken(), timeoutMs = 15000, raw = false, repo = null } = {}) {
  const url = path.startsWith("http") ? path : API + path;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(url, {
      headers: {
        Accept: "application/vnd.github+json",
        ...(token ? { Authorization: `token ${token}` } : {}),
      },
      signal: ctrl.signal,
    });
  } catch (err) {
    clearTimeout(timer);
    const aborted = err?.name === "AbortError";
    throw new GitHubError(aborted ? "Tiempo de espera agotado con GitHub." : "No se pudo conectar con GitHub. Revisa tu conexión.", {
      status: 0, reason: "fetch_failed", repo,
    });
  }
  clearTimeout(timer);
  if (res.ok) return raw ? res : await res.json();
  let data = null;
  try { data = await res.json(); } catch { /* cuerpo no JSON */ }
  const reason = classify(res.status, data, res.headers);
  const resetHeader = Number(res.headers.get("x-ratelimit-reset") || 0);
  throw new GitHubError(messageFor(res.status, reason, data), {
    status: res.status, reason, resetAt: resetHeader ? resetHeader * 1000 : null, repo,
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function withRetry(fn, statuses = [401, 403, 404, 429], retries = MAX_RETRIES) {
  for (let attempt = 0; ; attempt++) {
    try { return await fn(); }
    catch (err) {
      if (!(err instanceof GitHubError) || !statuses.includes(err.status) || attempt >= retries) throw err;
      await sleep(300 * (attempt + 1));
    }
  }
}

export async function searchRepositories(query, { perPage = 6 } = {}) {
  const q = query.trim();
  if (!q) return [];
  const key = `search:${q}:${perPage}`;
  const cached = cacheGet(key, TTL.search);
  if (cached) return cached;
  const params = new URLSearchParams({ q, sort: "stars", order: "desc", per_page: String(perPage) });
  const data = await ghFetch(`/search/repositories?${params}`);
  const items = (data.items || []).map(normalizeRepoItem);
  cacheSet(key, items);
  return items;
}

export async function getRepoInfo(repo) {
  const key = `repo:${repo.toLowerCase()}`;
  const cached = cacheGet(key, TTL.repo);
  if (cached) return cached;
  const data = await ghFetch(`/repos/${repo}`, { repo });
  const info = normalizeRepoItem(data);
  cacheSet(key, info);
  return info;
}

// Igual que cg() de star-history: extrae la página "last" del header Link
export function parseLinkLast(link, currentPage) {
  const m = /[?&]page=(\d+)[^>]*>;\s*rel="last"/.exec(link || "");
  if (m) return Number(m[1]);
  if (/rel="next"/.test(link || "")) {
    throw new GitHubError("GitHub: no se pudo leer el número de páginas del header Link.", { reason: "unknown" });
  }
  return /rel="prev"/.test(link || "") ? currentPage : 1;
}

async function getHistoryPage(repo, page, token) {
  const res = await ghFetch(`/repos/${repo}/stargazers/history?page=${page}`, { token, raw: true, repo });
  const data = await res.json();
  return { weeks: Array.isArray(data) ? data : [], lastPage: parseLinkLast(res.headers.get("link") || "", page) };
}

function walkShifted(pages) {
  if (pages.some((p) => p.lastPage !== pages[0].lastPage)) return true;
  const seen = new Set();
  for (const p of pages) {
    for (const w of p.weeks) {
      if (seen.has(w.week)) return true;
      seen.add(w.week);
    }
  }
  return false;
}

async function walkHistory(repo, token, onProgress) {
  const fetchPage = (p) => withRetry(() => getHistoryPage(repo, p, token));
  const run = async () => {
    const first = await fetchPage(1);
    onProgress?.(Math.min(1, first.lastPage), first.lastPage);
    const restPages = [];
    for (let p = 2; p <= first.lastPage; p++) restPages.push(p);
    const pages = [first];
    for (let i = 0; i < restPages.length; i += BATCH_SIZE) {
      const batch = restPages.slice(i, i + BATCH_SIZE);
      const got = await Promise.all(batch.map((p) => fetchPage(p)));
      pages.push(...got);
      onProgress?.(Math.min(i + BATCH_SIZE + 1, first.lastPage), first.lastPage);
    }
    return pages;
  };
  let pages = await run();
  if (walkShifted(pages)) pages = await run();
  return pages.map((p) => p.weeks);
}

export async function getStarHistory(repo, { token = getToken(), onProgress } = {}) {
  const key = `history:${repo.toLowerCase()}`;
  const cached = cacheGet(key, TTL.history);
  if (cached) { onProgress?.(1, 1); return cached; }
  const weeks = await walkHistory(repo, token, onProgress);
  cacheSet(key, weeks);
  return weeks;
}

// OA() + BA() de star-history: buckets semanales -> serie diaria acumulada
export function buildDailyHistory(weeks, now = new Date()) {
  const flat = (weeks || [])
    .flat()
    .filter((w) => w && Array.isArray(w.days))
    .sort((a, b) => a.week - b.week);
  if (!flat.length) return { firstDay: null, daily: [], cumulative: [] };
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const firstDay = flat[0].week * 1000;
  const totalDays = Math.floor((todayUtc - firstDay) / 864e5) + 1;
  let daily = [];
  for (const w of flat) daily.push(...w.days.map((d) => Number(d) || 0));
  if (totalDays > 0 && daily.length > totalDays) daily = daily.slice(0, totalDays);
  const cumulative = new Array(daily.length);
  let acc = 0;
  for (let i = 0; i < daily.length; i++) { acc += daily[i]; cumulative[i] = acc; }
  return { firstDay, daily, cumulative };
}

export function buildStarRecords(weeks, createdAt, liveCount, now = new Date(), maxPoints = 240) {
  const { firstDay, cumulative } = buildDailyHistory(weeks, now);
  const records = [];
  const createdMs = Date.parse(createdAt || "") || null;
  const dayOf = (i) => new Date(firstDay + i * 864e5).toISOString();
  if (firstDay == null) {
    if (createdMs) records.push({ date: new Date(createdMs).toISOString(), count: 0 });
    records.push({ date: now.toISOString(), count: liveCount || 0 });
    return records;
  }
  const firstIdx = cumulative.findIndex((v) => v > 0);
  const firstStarMs = firstIdx >= 0 ? firstDay + firstIdx * 864e5 : null;
  if (createdMs && firstStarMs != null && createdMs < firstStarMs) {
    records.push({ date: new Date(createdMs).toISOString(), count: 0 });
  } else if (firstIdx > 0) {
    records.push({ date: dayOf(0), count: 0 });
  }
  if (firstIdx >= 0) {
    const lastIdx = cumulative.length - 1;
    const span = lastIdx - firstIdx;
    const want = Math.min(maxPoints, span + 1);
    for (let w = 0; w < want; w++) {
      const idx = firstIdx + Math.round((w * span) / Math.max(want - 1, 1));
      records.push({ date: dayOf(idx), count: cumulative[idx] });
    }
  }
  records.push({ date: now.toISOString(), count: liveCount ?? cumulative[cumulative.length - 1] ?? 0 });
  return records;
}

export function describeError(err) {
  const e = err instanceof GitHubError ? err : new GitHubError(String(err?.message || err));
  const resetTxt = e.resetAt ? ` Se restablece a las ${new Date(e.resetAt).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })}.` : "";
  const map = {
    token_required: "El historial necesita un token de GitHub.",
    token_invalid: "Tu token de GitHub no es válido o ha caducado. Actualízalo o bórralo.",
    rate_limit: `Límite de peticiones de GitHub alcanzado.${resetTxt}${getToken() ? "" : " Añade un token (gratis) para subir el límite."}`,
    forbidden: "GitHub denegó el acceso a este repositorio (privado, SSO o permisos del token).",
    not_found: "Repositorio no encontrado.",
    legal: "Repositorio no disponible por una solicitud legal.",
    fetch_failed: "No se pudo conectar con GitHub. Revisa tu conexión e inténtalo de nuevo.",
    unknown: e.message || "Error inesperado al consultar GitHub.",
  };
  return map[e.reason] || e.message || "Error inesperado al consultar GitHub.";
}
