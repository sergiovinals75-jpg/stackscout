import {
  getToken, setToken, getRepoInfo, getStarHistory,
  buildStarRecords, describeError,
} from "./github.js";
import { normalizeRepoInput, isValidRepo, searchLocalIndex, notIndexedCandidate } from "./search.js";
import { buildSearchPlan, exampleNeeds } from "./domains.js";
import { runPlan, pickInitialSelection, selectedCombo } from "./stack.js";
import { buildGuide, roleUsage } from "./guide.js";
import { renderStarChart, PALETTE } from "./chart.js";
import { escapeHtml, formatCompact, formatNumber, timeAgo } from "./util.js";
import { track, pageview } from "./analytics.js";

const $ = (id) => document.getElementById(id);
const els = {
  viewNeed: $("view-need"), viewCompare: $("view-compare"),
  navNeed: $("nav-need"), navCompare: $("nav-compare"), compareCount: $("compare-count"),
  brand: $("brand"),
  searchInput: $("repo-search-input"), searchList: $("repo-search-list"), searchWrap: $("repo-search"),
  needForm: $("need-form"), needInput: $("need-input"), needSubmit: $("need-submit"),
  needExamples: $("need-examples"), planArea: $("plan-area"),
  compareChips: $("compare-chips"), compareErrors: $("compare-errors"),
  compareToolbar: $("compare-toolbar"), compareEmpty: $("compare-empty"),
  chartWrap: $("chart-wrap"),
  modeDateBtn: $("mode-date"), modeTimelineBtn: $("mode-timeline"),
  logToggle: $("log-toggle"), copyLinkBtn: $("copy-link"), exportCsvBtn: $("export-csv"),
  exampleCompareBtn: $("example-compare"), focusSearchBtn: $("focus-search"),
  tokenBtn: $("token-btn"), tokenDialog: $("token-dialog"), tokenForm: $("token-form"),
  tokenInput: $("token-input"), tokenStatus: $("token-status"), tokenClear: $("token-clear"),
  toasts: $("toasts"),
};

const state = {
  index: [],
  view: "need",
  plan: null,
  planText: "",
  results: null,       // array de { role, status, candidates, error }
  selection: [],       // índice de candidato elegido por rol
  running: false,
  compare: [],         // ["owner/repo", ...] en orden de color
  data: new Map(),     // repo -> { repo, status, info, records, error, progress }
  chartType: "date",
  logscale: false,
};

/* ------------------------------------------------------------------ */
/* Utilidades UI                                                       */
/* ------------------------------------------------------------------ */

function toast(message, kind = "info") {
  const el = document.createElement("div");
  el.className = `toast toast-${kind}`;
  el.textContent = message;
  els.toasts.appendChild(el);
  setTimeout(() => { el.classList.add("toast-out"); setTimeout(() => el.remove(), 250); }, 3200);
}

function colorFor(repo) {
  const i = state.compare.indexOf(repo);
  return PALETTE[(i < 0 ? 0 : i) % PALETTE.length];
}

/* ------------------------------------------------------------------ */
/* Rutas por hash                                                      */
/* ------------------------------------------------------------------ */

function parseHash() {
  const raw = location.hash.replace(/^#/, "");
  if (!raw || raw === "/") return { view: "need" };
  if (raw.startsWith("/")) {
    const [path, qs = ""] = raw.split("?");
    const params = new URLSearchParams(qs);
    if (path === "/comparar") {
      const hasRepos = params.has("repos");
      const repos = hasRepos
        ? params.get("repos").split(",").map(normalizeRepoInput).filter(isValidRepo)
        : null;
      const logParam = params.get("logscale");
      return {
        view: "compare",
        hasRepos,
        repos: repos || [],
        type: params.get("type") === "timeline" ? "timeline" : "date",
        log: logParam !== null && logParam !== "0",
      };
    }
    if (path === "/necesidad") return { view: "need", q: params.get("q") || "" };
    return { view: "need" };
  }
  // Compatibilidad con el hash estilo star-history: #owner/repo&owner2/repo2&type=date&logscale
  const repos = [];
  let type = "date";
  let log = false;
  for (const part of raw.split("&").filter(Boolean)) {
    if (part === "logscale") log = true;
    else if (part.startsWith("type=")) type = part.slice(5) === "timeline" ? "timeline" : "date";
    else if (part.startsWith("legend=")) continue;
    else repos.push(normalizeRepoInput(part));
  }
  return { view: "compare", hasRepos: true, repos: repos.filter(isValidRepo), type, log };
}

function writeHash(hash) {
  try {
    if (location.hash === hash) return;
    history.replaceState(null, "", hash);
  } catch { /* file:// u origen opaco */ }
}

function compareHash() {
  const params = new URLSearchParams();
  if (state.compare.length) params.set("repos", state.compare.join(","));
  if (state.chartType === "timeline") params.set("type", "timeline");
  if (state.logscale) params.set("logscale", "1");
  const qs = params.toString();
  return `#/comparar${qs ? `?${qs}` : ""}`;
}

function needHash() {
  return state.planText ? `#/necesidad?q=${encodeURIComponent(state.planText)}` : "#/";
}

function showView(view) {
  const changed = state.view !== view;
  state.view = view;
  els.viewNeed.hidden = view !== "need";
  els.viewCompare.hidden = view !== "compare";
  els.navNeed.classList.toggle("active", view === "need");
  els.navCompare.classList.toggle("active", view === "compare");
  els.navNeed.setAttribute("aria-current", view === "need" ? "page" : "false");
  els.navCompare.setAttribute("aria-current", view === "compare" ? "page" : "false");
  if (changed) {
    pageview(
      view === "compare" ? "/comparativa" : "/necesidad",
      view === "compare" ? "Comparativa de estrellas" : "Necesidad",
    );
  }
}

function openCompare() {
  showView("compare");
  writeHash(compareHash());
  for (const repo of state.compare) ensureRepo(repo);
  renderCompareUI();
}

function openNeed() {
  showView("need");
  writeHash(needHash());
  renderPlan();
}

/* ------------------------------------------------------------------ */
/* Comparativa de estrellas                                            */
/* ------------------------------------------------------------------ */

function updateCompareCount() {
  const n = state.compare.length;
  els.compareCount.hidden = n === 0;
  els.compareCount.textContent = String(n);
}

function ensureRepo(repo, { force = false } = {}) {
  const existing = state.data.get(repo);
  if (existing && !force && existing.status !== "error") return;
  const entry = { repo, status: "loading", info: existing?.info || null, records: null, error: null, progress: null };
  state.data.set(repo, entry);
  (async () => {
    try {
      const [info, weeks] = await Promise.all([
        getRepoInfo(repo),
        getStarHistory(repo, {
          onProgress: (done, total) => {
            entry.progress = { done, total };
            if (state.view === "compare") renderCompareChips();
          },
        }),
      ]);
      entry.info = info;
      entry.records = buildStarRecords(weeks, info.created_at, info.stargazers_count);
      entry.status = "done";
      entry.error = null;
    } catch (err) {
      entry.status = "error";
      entry.error = err;
    }
    if (!state.compare.includes(repo)) return; // se quitó mientras cargaba
    if (state.view === "compare") renderCompareUI();
    if (state.results) renderPlan();
  })();
  if (state.view === "compare") renderCompareUI();
}

function addToCompare(rawRepo, { navigate = true } = {}) {
  const repo = normalizeRepoInput(rawRepo);
  if (!isValidRepo(repo)) {
    toast("Formato no válido. Escribe owner/repo, un nombre o una URL de GitHub.", "warn");
    return;
  }
  if (!state.compare.includes(repo)) state.compare.push(repo);
  updateCompareCount();
  if (navigate && state.view !== "compare") {
    showView("compare");
    writeHash(compareHash());
  }
  if (state.view === "compare") writeHash(compareHash());
  ensureRepo(repo);
  renderCompareUI();
  if (state.results) renderPlan();
}

function removeFromCompare(repo) {
  state.compare = state.compare.filter((r) => r !== repo);
  state.data.delete(repo);
  updateCompareCount();
  if (state.view === "compare") writeHash(compareHash());
  renderCompareUI();
  if (state.results) renderPlan();
}

function toggleCompareRepo(repo) {
  if (state.compare.includes(repo)) removeFromCompare(repo);
  else addToCompare(repo, { navigate: false });
}

function renderCompareChips() {
  const chips = state.compare.map((repo, i) => {
    const entry = state.data.get(repo);
    const color = PALETTE[i % PALETTE.length];
    let meta;
    if (!entry || entry.status === "loading") {
      const prog = entry?.progress ? `${entry.progress.done}/${entry.progress.total}` : "…";
      meta = `<span class="chip-status"><span class="mini-spinner" aria-hidden="true"></span>${prog}</span>`;
    } else if (entry.status === "error") {
      meta = `<span class="chip-error" title="${escapeHtml(describeError(entry.error))}">⚠</span>`;
    } else {
      meta = `★ ${formatCompact(entry.info.stargazers_count)}`;
    }
    return `<span class="compare-chip" style="--chip:${color}">
      <span class="chip-dot" aria-hidden="true"></span>
      <a class="chip-name" href="https://github.com/${escapeHtml(repo)}" target="_blank" rel="noopener noreferrer">${escapeHtml(repo)}</a>
      <span class="chip-meta">${meta}</span>
      <button type="button" class="chip-x" data-remove="${escapeHtml(repo)}" aria-label="Quitar ${escapeHtml(repo)} de la comparativa">×</button>
    </span>`;
  });
  if (state.compare.length) {
    chips.push(`<button type="button" class="btn btn-ghost btn-sm" data-clear-compare>Limpiar todo</button>`);
  }
  els.compareChips.innerHTML = chips.join("");

  const errored = state.compare
    .map((repo) => ({ repo, entry: state.data.get(repo) }))
    .filter(({ entry }) => entry && entry.status === "error");
  els.compareErrors.innerHTML = errored.map(({ repo, entry }) => `
    <div class="compare-error" role="alert">
      <span>⚠ <strong>${escapeHtml(repo)}</strong>: ${escapeHtml(describeError(entry.error))}</span>
      <button type="button" class="btn btn-ghost btn-sm" data-retry="${escapeHtml(repo)}">Reintentar</button>
      ${entry.error?.reason === "rate_limit" || entry.error?.reason === "token_invalid" ? `<button type="button" class="btn btn-ghost btn-sm" data-open-token>Token…</button>` : ""}
    </div>`).join("");
}

function exportCsv() {
  const rows = ["Repository,Date,Stars"];
  for (const repo of state.compare) {
    const entry = state.data.get(repo);
    if (entry?.status !== "done") continue;
    for (const r of entry.records) rows.push(`${repo},${String(r.date).slice(0, 10)},${r.count}`);
  }
  if (rows.length === 1) { toast("Aún no hay datos para exportar.", "warn"); return; }
  const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8" });
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const a = document.createElement("a");
  const url = URL.createObjectURL(blob);
  a.href = url;
  a.download = `stackscout-estrellas-${stamp}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  toast("CSV descargado");
}

function renderCompareUI() {
  if (state.view !== "compare") return;
  const hasRepos = state.compare.length > 0;
  els.compareEmpty.hidden = hasRepos;
  els.compareToolbar.hidden = !hasRepos;
  els.chartWrap.hidden = !hasRepos;
  renderCompareChips();
  if (!hasRepos) return;

  els.modeDateBtn.setAttribute("aria-pressed", String(state.chartType === "date"));
  els.modeTimelineBtn.setAttribute("aria-pressed", String(state.chartType === "timeline"));
  els.logToggle.checked = state.logscale;

  const datasets = [];
  state.compare.forEach((repo, i) => {
    const entry = state.data.get(repo);
    if (entry?.status === "done" && entry.records?.length) {
      datasets.push({ repo, name: entry.info?.full_name || repo, color: PALETTE[i % PALETTE.length], records: entry.records });
    }
  });
  els.exportCsvBtn.disabled = datasets.length === 0;

  if (!datasets.length) {
    const anyLoading = state.compare.some((r) => !state.data.get(r) || state.data.get(r).status === "loading");
    els.chartWrap.innerHTML = `<div class="chart-placeholder">${anyLoading
      ? `<span class="spinner" aria-hidden="true"></span> Cargando historial de estrellas desde GitHub…`
      : "No se pudo cargar ningún historial de estrellas. Revisa los avisos de arriba."}</div>`;
    return;
  }
  renderStarChart(els.chartWrap, datasets, { mode: state.chartType, logscale: state.logscale });
}

/* ------------------------------------------------------------------ */
/* Vista "¿Qué quieres construir?"                                     */
/* ------------------------------------------------------------------ */

function renderExamples() {
  els.needExamples.innerHTML = exampleNeeds().map((ex, i) =>
    `<button type="button" class="chip-example" data-example="${i}">${escapeHtml(ex.label)}</button>`
  ).join("");
}

// Para la analítica solo mandamos el dominio detectado (nunca el texto que escribe el usuario).
function planDomainLabel(plan) {
  const ids = (plan?.domains || []).map((d) => d.id);
  return ids.length ? ids.join("+") : "generico";
}

function roleBadge(cand) {
  return cand.reasons.slice(0, 4).map((r) => `<span class="badge">${escapeHtml(r)}</span>`).join("");
}

function repoCardHtml(cand, role, roleIndex, selected) {
  const repo = cand.repo;
  const key = repo.full_name.toLowerCase();
  const inCompare = state.compare.includes(key);
  const meta = [
    `<span title="${formatNumber(repo.stargazers_count)} estrellas">★ ${formatCompact(repo.stargazers_count)}</span>`,
    `<span title="${formatNumber(repo.forks_count)} forks">⑂ ${formatCompact(repo.forks_count)}</span>`,
    repo.language ? `<span>${escapeHtml(repo.language)}</span>` : "",
    repo.license ? `<span>${escapeHtml(repo.license === "NOASSERTION" ? "Licencia propia" : repo.license)}</span>` : "",
    repo.pushed_at ? `<span title="Último push">${escapeHtml(timeAgo(repo.pushed_at))}</span>` : "",
  ].filter(Boolean).join('<span class="sep" aria-hidden="true">·</span>');

  return `
  <div class="repo-card${selected ? " is-selected" : ""}">
    <img class="repo-avatar" src="${escapeHtml(repo.owner?.avatar_url || "")}" alt="" width="40" height="40" loading="lazy" onerror="this.style.visibility='hidden'">
    <div class="repo-main">
      <div class="repo-title-row">
        <a class="repo-name" href="${escapeHtml(repo.html_url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(repo.full_name)}</a>
        ${selected ? `<span class="pick-badge">Recomendado</span>` : ""}
      </div>
      <p class="repo-desc">${escapeHtml(repo.description || "Sin descripción.")}</p>
      <div class="repo-meta">${meta}</div>
      <div class="repo-tags">${roleBadge(cand)}</div>
    </div>
    <div class="repo-actions">
      <button type="button" class="btn btn-sm ${inCompare ? "btn-done" : "btn-outline"}" data-action="toggle-compare" data-repo="${escapeHtml(key)}" aria-pressed="${inCompare}">
        ${inCompare ? "✓ En comparativa" : "+ Comparar estrellas"}
      </button>
      <a class="btn btn-ghost btn-sm" href="${escapeHtml(repo.html_url)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
    </div>
  </div>`;
}

function skeletonHtml(role) {
  return `
  <div class="role-card is-loading" aria-busy="true">
    <div class="role-head">
      <div class="role-body-head">
        <h3>${escapeHtml(role.label)}</h3>
        <p>${escapeHtml(role.desc)}</p>
      </div>
      <span class="role-status"><span class="mini-spinner" aria-hidden="true"></span> Buscando…</span>
    </div>
    <div class="skeleton-lines" aria-hidden="true"><span></span><span></span><span></span></div>
  </div>`;
}

function renderRoleCard(entry, i, showSource = false) {
  const role = entry.role;
  const head = `
    <div class="role-head">
      <div class="role-num" aria-hidden="true">${String(i + 1).padStart(2, "0")}</div>
      <div class="role-body-head">
        <h3>${escapeHtml(role.label)}</h3>
        <p>${escapeHtml(role.desc)}${showSource && role.sourceTitle ? ` <span class="role-source">${escapeHtml(role.sourceTitle)}</span>` : ""}</p>
      </div>
      <span class="role-status">${entry.status === "loading" ? `<span class="mini-spinner" aria-hidden="true"></span> Buscando…` :
        entry.status === "error" ? `⚠ Error` :
        entry.status === "done" ? `${entry.candidates.length} opci${entry.candidates.length === 1 ? "ón" : "ones"}` : "En cola"}</span>
    </div>`;

  if (entry.status === "error") {
    const isLimit = entry.error?.reason === "rate_limit" || entry.error?.reason === "token_invalid";
    return `<article class="role-card role-error">${head}
      <div class="role-message">
        <p>${escapeHtml(describeError(entry.error))}</p>
        <div class="role-message-actions">
          <button type="button" class="btn btn-outline btn-sm" data-action="retry-plan">Reintentar</button>
          ${isLimit ? `<button type="button" class="btn btn-outline btn-sm" data-action="open-token">Añadir token…</button>` : ""}
        </div>
      </div>
    </article>`;
  }

  if (entry.status !== "done") {
    return skeletonHtml(role);
  }

  if (!entry.candidates.length) {
    return `<article class="role-card">${head}
      <div class="role-message"><p>Sin resultados en GitHub para “${escapeHtml(role.queries[0])}”. Prueba a reformular tu necesidad.</p></div>
    </article>`;
  }

  const selIdx = state.selection[i] >= 0 && state.selection[i] < entry.candidates.length ? state.selection[i] : 0;
  const cand = entry.candidates[selIdx];
  const alts = entry.candidates
    .map((c, idx) => ({ c, idx }))
    .filter(({ idx }) => idx !== selIdx);
  const altHtml = alts.length ? `
    <div class="role-alts" aria-label="Alternativas para ${escapeHtml(role.label)}">
      <span class="alts-label">Alternativas:</span>
      ${alts.map(({ c, idx }) => `
        <button type="button" class="alt-btn" data-action="swap" data-role-index="${i}" data-cand-index="${idx}" title="${escapeHtml(c.repo.description || c.repo.full_name)} · score ${c.score}">
          <span class="alt-name">${escapeHtml(c.repo.full_name)}</span>
          <span class="alt-stars">★ ${formatCompact(c.repo.stargazers_count)}</span>
        </button>`).join("")}
    </div>` : "";

  const usage = roleUsage(role, cand.repo);
  const usageHtml = `
    <div class="role-usage">
      <div class="usage-block">
        <h4>Cómo se usa en tu app</h4>
        <p>${escapeHtml(usage.howTo)}</p>
        <p class="usage-install"><strong>Integración:</strong> ${escapeHtml(usage.install)}</p>
        ${usage.notes.length ? `<ul class="usage-notes">${usage.notes.map((n) => `<li>${escapeHtml(n)}</li>`).join("")}</ul>` : ""}
      </div>
      <div class="usage-block">
        <h4>Lo que tienes que hacer tú</h4>
        <ul class="usage-todo">${usage.youDo.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>
      </div>
    </div>`;

  return `<article class="role-card" data-role="${escapeHtml(role.id)}">
    ${head}
    ${repoCardHtml(cand, role, i, true)}
    ${altHtml}
    ${usageHtml}
  </article>`;
}

function guideHtml(guide) {
  return `
  <section class="build-guide card" id="build-guide" aria-label="Prompt maestro para tu agente de IA">
    <div class="guide-head">
      <div>
        <p class="eyebrow">Prompt maestro</p>
        <h2>Todo lo que tu agente de IA necesita para construirlo</h2>
        <p class="muted">Un único prompt autocontenido y ejecutable: objetivo, stack, cómo integrar cada pieza, <strong>preparación</strong> (qué hace el agente y qué te tiene que pedir a ti), <strong>orden de construcción por fases</strong> y criterios de aceptación. Cópialo y pégalo como primer mensaje en Claude Code, Cursor, Codex…</p>
        <div class="plan-tags">
          <span class="tag">${guide.roles.length} repos</span>
          <span class="tag tag-soft">${guide.prepAgent} tareas para el agente</span>
          <span class="tag tag-soft">${guide.prepHuman} cosas que te pedirá a ti</span>
          <span class="tag tag-soft">${guide.steps.length} fases</span>
        </div>
      </div>
      <div class="guide-actions">
        <button type="button" class="btn btn-primary" data-action="copy-brief">Copiar prompt maestro</button>
        <button type="button" class="btn btn-outline btn-sm" data-action="download-brief">Descargar .md</button>
      </div>
    </div>
    <pre class="brief-preview brief-preview-tall" tabindex="0" aria-label="Prompt maestro para el agente de IA">${escapeHtml(guide.brief)}</pre>
  </section>`;
}

function currentGuide() {
  if (!state.plan || !state.results) return null;
  const picks = selectedCombo(state.results, state.selection);
  if (!picks.length) return null;
  return buildGuide(state.planText, state.plan, picks);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch { return false; }
  }
}

function downloadBrief(guide) {
  const slug = (state.plan?.title || "stack")
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "stack";
  const blob = new Blob([guide.brief], { type: "text/markdown;charset=utf-8" });
  const a = document.createElement("a");
  const url = URL.createObjectURL(blob);
  a.href = url;
  a.download = `prompt-maestro-${slug}.md`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  toast("Prompt maestro descargado (.md)");
}

function renderPlan() {
  if (!state.plan) {
    els.planArea.hidden = true;
    els.planArea.innerHTML = "";
    return;
  }
  const plan = state.plan;
  const results = state.results;
  const combo = selectedCombo(results, state.selection);
  const totalRoles = plan.roles.length;
  const finished = results ? results.filter((r) => r.status === "done" || r.status === "error").length : 0;

  const domainTags = plan.domains.length
    ? plan.domains.map((d) => `<span class="tag">${escapeHtml(d.icon)} ${escapeHtml(d.title)}</span>`).join("")
    : `<span class="tag">🧩 Búsqueda genérica</span>`;

  let rolesHtml;
  if (!results) {
    rolesHtml = plan.roles.map((role) => skeletonHtml(role)).join("");
  } else {
    const multiDomain = plan.domains.length > 1;
    rolesHtml = results.map((entry, i) => renderRoleCard(entry, i, multiDomain)).join("");
  }

  const progressText = state.running
    ? `Buscando en GitHub… ${finished}/${totalRoles} piezas`
    : results
      ? `${combo.length} de ${totalRoles} piezas tienen recomendación`
      : "Preparando búsqueda…";

  const queriesHtml = plan.roles.map((role) => `
    <li><strong>${escapeHtml(role.label)}</strong>: ${role.queries.map((q) => `<code>${escapeHtml(q)}</code>`).join(" / ")}</li>`).join("");

  const guide = currentGuide();

  els.planArea.hidden = false;
  els.planArea.innerHTML = `
    <div class="plan-header card">
      <div class="plan-heading">
        <p class="eyebrow">Plan de búsqueda</p>
        <h2><span class="plan-icon" aria-hidden="true">${escapeHtml(plan.icon || "🧩")}</span>${escapeHtml(plan.title)}</h2>
        <p class="plan-summary">${escapeHtml(plan.summary)}</p>
        <div class="plan-tags">
          ${domainTags}
          <span class="tag tag-soft">${totalRoles} piezas</span>
          <span class="tag tag-soft" id="plan-progress" aria-live="polite">${escapeHtml(progressText)}</span>
        </div>
      </div>
      <div class="plan-actions">
        <button type="button" class="btn btn-primary" data-action="add-combo" ${combo.length ? "" : "disabled"}>
          ${combo.length ? `Añadir combo a la comparativa (${combo.length})` : "Añadir combo a la comparativa"}
        </button>
        <div class="plan-actions-row">
          <button type="button" class="btn btn-outline btn-sm" data-action="goto-guide" ${guide ? "" : "disabled"}>Cómo construir la app ↓</button>
          <button type="button" class="btn btn-ghost btn-sm" data-action="retry-plan" ${state.running ? "disabled" : ""}>↻ Reintentar</button>
        </div>
      </div>
    </div>
    <div class="roles">${rolesHtml}</div>
    ${guide ? guideHtml(guide) : ""}
    <details class="plan-queries card">
      <summary>Ver búsquedas realizadas en GitHub</summary>
      <ul>${queriesHtml}</ul>
      <p class="muted small">Cada búsqueda usa <code>api.github.com/search/repositories</code> ordenada por estrellas. Los resultados se guardan en caché 12 h en tu navegador.</p>
    </details>`;

  if (state.results) attachPlanHandlers();
}

function attachPlanHandlers() {
  // Delegación de eventos en #plan-area
  if (els.planArea.dataset.bound) return;
  els.planArea.dataset.bound = "1";
  els.planArea.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-action]");
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === "swap") {
      const ri = Number(btn.dataset.roleIndex);
      const ci = Number(btn.dataset.candIndex);
      state.selection[ri] = ci;
      track("cambiar-alternativa");
      renderPlan();
    } else if (action === "toggle-compare") {
      toggleCompareRepo(btn.dataset.repo);
      track("comparar-repo");
    } else if (action === "add-combo") {
      const picks = selectedCombo(state.results, state.selection);
      if (!picks.length) { toast("Aún no hay recomendaciones para añadir.", "warn"); return; }
      for (const { candidate } of picks) {
        const key = candidate.repo.full_name.toLowerCase();
        if (!state.compare.includes(key)) state.compare.push(key);
      }
      updateCompareCount();
      openCompare();
      toast(`${picks.length} repos añadidos a la comparativa`);
      track("anadir-combo-comparativa", `${picks.length} repos`);
    } else if (action === "retry-plan") {
      if (!state.running) runNeed(state.planText, { skipHash: true });
    } else if (action === "open-token") {
      openTokenDialog();
    } else if (action === "goto-guide") {
      document.getElementById("build-guide")?.scrollIntoView({ behavior: "smooth", block: "start" });
      track("abrir-guia");
    } else if (action === "copy-brief" || action === "download-brief") {
      const guide = currentGuide();
      if (!guide) { toast("Aún no hay repos elegidos para generar el prompt maestro.", "warn"); return; }
      if (action === "download-brief") { downloadBrief(guide); track("descargar-prompt-md"); }
      else copyText(guide.brief).then((ok) => {
        if (ok) {
          toast("Prompt maestro copiado. Pégalo como primer mensaje de tu agente de IA.");
          track("copiar-prompt-maestro");
          return;
        }
        // si el navegador bloquea el portapapeles, dejamos el prompt seleccionado para Ctrl+C
        const pre = document.querySelector("#build-guide .brief-preview");
        if (pre) {
          pre.scrollIntoView({ block: "center" });
          const range = document.createRange();
          range.selectNodeContents(pre);
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
          pre.focus();
        }
        toast("No se pudo copiar solo: tienes el prompt seleccionado, pulsa Ctrl+C.", "warn");
      });
    }
  });
}

async function runNeed(text, { skipHash = false } = {}) {
  const clean = String(text || "").trim();
  if (!clean) { toast("Describe qué quieres construir.", "warn"); return; }
  if (state.running) return;
  state.planText = clean;
  state.plan = buildSearchPlan(clean);
  state.results = null;
  state.selection = [];
  state.running = true;
  els.needSubmit.disabled = true;
  els.needSubmit.textContent = "Analizando…";
  if (!skipHash) {
    showView("need");
    writeHash(needHash());
  }
  renderPlan();

  const token = clean;
  try {
    const results = await runPlan(state.plan, {
      onUpdate: (partial) => {
        if (state.planText !== token) return;
        state.results = partial;
        state.selection = pickInitialSelection(partial);
        renderPlan();
      },
    });
    if (state.planText === token) {
      state.results = results;
      state.selection = pickInitialSelection(results);
    }
  } catch (err) {
    console.error(err);
    toast(describeError(err), "warn");
  } finally {
    state.running = false;
    els.needSubmit.disabled = false;
    els.needSubmit.textContent = "Buscar stack";
    if (state.planText === token) renderPlan();
  }
}

/* ------------------------------------------------------------------ */
/* Buscador global de repos (misma estructura que star-history)       */
/* ------------------------------------------------------------------ */

function initRepoSearch() {
  const input = els.searchInput;
  const list = els.searchList;
  let suggestions = [];
  let notIndexed = null;
  let highlight = -1;
  let open = false;

  const close = () => {
    open = false;
    highlight = -1;
    list.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
  };

  const totalOptions = () => suggestions.length + (notIndexed ? 1 : 0);

  const nameHtml = (name, indices) => {
    const set = new Set(indices || []);
    return Array.from(name).map((ch, i) => (set.has(i) ? `<mark>${escapeHtml(ch)}</mark>` : escapeHtml(ch))).join("");
  };

  const render = () => {
    if (!totalOptions()) { close(); list.innerHTML = ""; return; }
    const rows = suggestions.map((s, i) => `
      <li role="option" id="search-opt-${i}" aria-selected="${i === highlight}" class="${i === highlight ? "is-active" : ""}" data-pick="${escapeHtml(s.name)}">
        <span class="opt-name">${nameHtml(s.name, s.indices)}</span>
        <span class="opt-meta"><span class="opt-rank">#${s.rank}</span><span class="opt-stars">★ ${formatCompact(s.stars_total)}</span></span>
      </li>`);
    if (notIndexed) {
      const i = suggestions.length;
      rows.push(`<li role="option" id="search-opt-${i}" aria-selected="${i === highlight}" class="${i === highlight ? "is-active" : ""} opt-external" data-pick="${escapeHtml(notIndexed)}">
        <span class="opt-name">${escapeHtml(notIndexed)} <span class="opt-note">— no indexado</span></span>
        <span class="opt-meta opt-go">Consultar en GitHub →</span>
      </li>`);
    }
    list.innerHTML = rows.join("");
    list.hidden = false;
    open = true;
    input.setAttribute("aria-expanded", "true");
    if (highlight >= 0) input.setAttribute("aria-activedescendant", `search-opt-${highlight}`);
    else input.removeAttribute("aria-activedescendant");
  };

  const update = () => {
    suggestions = searchLocalIndex(state.index, input.value, 8);
    notIndexed = notIndexedCandidate(state.index, input.value, suggestions);
    highlight = -1;
    render();
  };

  const choose = (repo) => {
    close();
    input.value = "";
    suggestions = [];
    notIndexed = null;
    addToCompare(repo);
  };

  const submit = () => {
    const repo = normalizeRepoInput(input.value);
    if (!repo) { toast("Escribe un repositorio (owner/repo).", "warn"); return; }
    if (!isValidRepo(repo)) { toast("Formato no válido. Usa owner/repo o una URL de GitHub.", "warn"); return; }
    choose(repo);
  };

  input.addEventListener("input", update);
  input.addEventListener("focus", () => { if (totalOptions()) render(); });
  input.addEventListener("keydown", (ev) => {
    if (ev.key === "ArrowDown") {
      if (!open) { if (totalOptions()) render(); return; }
      ev.preventDefault();
      highlight = highlight < totalOptions() - 1 ? highlight + 1 : totalOptions() - 1;
      render();
    } else if (ev.key === "ArrowUp") {
      if (!open) return;
      ev.preventDefault();
      highlight = highlight > 0 ? highlight - 1 : -1;
      render();
    } else if (ev.key === "Enter") {
      ev.preventDefault();
      if (open && highlight >= 0) {
        if (highlight < suggestions.length) choose(suggestions[highlight].name);
        else if (notIndexed) choose(notIndexed);
      } else if (open && suggestions.length > 0) {
        choose(suggestions[0].name);
      } else {
        submit();
      }
    } else if (ev.key === "Escape") {
      close();
    }
  });
  list.addEventListener("mousedown", (ev) => {
    ev.preventDefault();
    const li = ev.target.closest("[data-pick]");
    if (li) choose(li.dataset.pick);
  });
  document.addEventListener("mousedown", (ev) => {
    if (!els.searchWrap.contains(ev.target)) close();
  });
}

/* ------------------------------------------------------------------ */
/* Token de GitHub                                                     */
/* ------------------------------------------------------------------ */

function openTokenDialog() {
  const t = getToken();
  els.tokenInput.value = t;
  els.tokenStatus.textContent = t
    ? `Token guardado en este navegador (${t.slice(0, 4)}…${t.slice(-4)}).`
    : "Sin token: GitHub limita a 60 peticiones/hora y 10 búsquedas/minuto.";
  els.tokenDialog.showModal();
}

function retryAfterTokenChange() {
  if (state.view === "compare") {
    for (const repo of state.compare) {
      const entry = state.data.get(repo);
      if (entry?.status === "error") ensureRepo(repo, { force: true });
    }
  }
  if (state.results?.some((r) => r.status === "error") && !state.running) {
    runNeed(state.planText, { skipHash: true });
  }
}

function initTokenDialog() {
  els.tokenBtn.addEventListener("click", openTokenDialog);
  els.tokenForm.addEventListener("submit", (ev) => {
    ev.preventDefault();
    setToken(els.tokenInput.value);
    els.tokenDialog.close();
    toast(getToken() ? "Token guardado" : "Token eliminado");
    retryAfterTokenChange();
  });
  els.tokenClear.addEventListener("click", () => {
    setToken("");
    els.tokenInput.value = "";
    els.tokenStatus.textContent = "Token eliminado.";
    toast("Token eliminado");
    retryAfterTokenChange();
  });
}

/* ------------------------------------------------------------------ */
/* Enrutado y arranque                                                 */
/* ------------------------------------------------------------------ */

function applyRoute(route, { initial = false } = {}) {
  if (route.view === "compare") {
    if (route.hasRepos) state.compare = [...new Set(route.repos)];
    state.chartType = route.type || "date";
    state.logscale = !!route.log;
    showView("compare");
    updateCompareCount();
    for (const repo of state.compare) ensureRepo(repo);
    renderCompareUI();
    return;
  }
  showView("need");
  const q = route.q || "";
  if (q) {
    els.needInput.value = q;
    if (q !== state.planText || (initial && !state.results)) {
      runNeed(q, { skipHash: true });
    } else {
      renderPlan();
    }
  } else {
    renderPlan();
  }
}

function init() {
  renderExamples();
  initRepoSearch();
  initTokenDialog();
  attachPlanHandlers();

  els.needForm.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const clean = els.needInput.value.trim();
    if (clean) track("buscar-stack", planDomainLabel(buildSearchPlan(clean)));
    runNeed(els.needInput.value);
  });

  els.needExamples.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-example]");
    if (!btn) return;
    const ex = exampleNeeds()[Number(btn.dataset.example)];
    if (!ex) return;
    els.needInput.value = ex.text;
    track("ejemplo-stack", ex.label);
    runNeed(ex.text);
  });

  els.navNeed.addEventListener("click", openNeed);
  els.navCompare.addEventListener("click", openCompare);
  els.brand.addEventListener("click", (ev) => { ev.preventDefault(); openNeed(); });

  els.compareChips.addEventListener("click", (ev) => {
    const removeBtn = ev.target.closest("[data-remove]");
    if (removeBtn) { removeFromCompare(removeBtn.dataset.remove); return; }
    if (ev.target.closest("[data-clear-compare]")) {
      state.compare = [];
      state.data.clear();
      updateCompareCount();
      writeHash(compareHash());
      renderCompareUI();
      if (state.results) renderPlan();
    }
  });

  els.compareErrors.addEventListener("click", (ev) => {
    const retry = ev.target.closest("[data-retry]");
    if (retry) { ensureRepo(retry.dataset.retry, { force: true }); return; }
    if (ev.target.closest("[data-open-token]")) openTokenDialog();
  });

  els.modeDateBtn.addEventListener("click", () => { state.chartType = "date"; writeHash(compareHash()); renderCompareUI(); });
  els.modeTimelineBtn.addEventListener("click", () => { state.chartType = "timeline"; writeHash(compareHash()); renderCompareUI(); });
  els.logToggle.addEventListener("change", () => { state.logscale = els.logToggle.checked; writeHash(compareHash()); renderCompareUI(); });

  els.copyLinkBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      toast("Enlace copiado");
      track("copiar-enlace");
    } catch {
      toast("No se pudo copiar el enlace.", "warn");
    }
  });
  els.exportCsvBtn.addEventListener("click", () => { track("exportar-csv"); exportCsv(); });
  els.exampleCompareBtn.addEventListener("click", () => {
    for (const repo of ["star-history/star-history", "morluto/rea"]) {
      if (!state.compare.includes(repo)) state.compare.push(repo);
    }
    updateCompareCount();
    openCompare();
  });
  els.focusSearchBtn.addEventListener("click", () => els.searchInput.focus());

  window.addEventListener("hashchange", () => applyRoute(parseHash()));

  // índice local de repos (dataset de star-history, 13.290 repos con estrellas y ranking)
  fetch("./data/repo-index.json")
    .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
    .then((data) => { if (Array.isArray(data)) state.index = data; })
    .catch((err) => console.warn("No se pudo cargar el índice local de repos:", err));

  const route = parseHash();
  if (route.view === "need" && !route.q) showView("need");
  applyRoute(route, { initial: true });
  updateCompareCount();
}

init();
