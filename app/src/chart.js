// Gráfica SVG de historial de estrellas (serie acumulada por fecha o timeline).

import { escapeHtml, formatCompact, formatDate } from "./util.js";

export const PALETTE = ["#4f46e5", "#0d9488", "#db2777", "#d97706", "#2563eb", "#7c3aed", "#059669", "#dc2626", "#0891b2", "#ca8a04"];

const VB_W = 960;
const VB_H = 440;
const M = { top: 24, right: 26, bottom: 46, left: 70 };

function niceDateTicks(min, max, target = 6) {
  const day = 864e5;
  const span = Math.max(max - min, day);
  const steps = [day, 2 * day, 7 * day, 14 * day, 30 * day, 61 * day, 91 * day, 182 * day, 365 * day, 730 * day, 1460 * day, 3652 * day, 7305 * day];
  const step = steps.find((s) => span / s <= target) || steps[steps.length - 1];
  const ticks = [];
  if (step >= 30 * day) {
    const monthsStep = Math.max(1, Math.round(step / (30 * day)));
    const d = new Date(min);
    let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
    while (t < min) {
      const dd = new Date(t);
      t = Date.UTC(dd.getUTCFullYear(), dd.getUTCMonth() + 1, 1);
    }
    let guard = 0;
    while (t <= max && guard++ < 200) {
      ticks.push(t);
      const dd = new Date(t);
      t = Date.UTC(dd.getUTCFullYear(), dd.getUTCMonth() + monthsStep, 1);
    }
  } else {
    let t = Math.ceil(min / step) * step;
    let guard = 0;
    while (t <= max && guard++ < 200) { ticks.push(t); t += step; }
  }
  return ticks;
}

function linearTicks(maxVal, target = 4) {
  if (maxVal <= 0) return [0];
  const raw = maxVal / target;
  const exp = Math.floor(Math.log10(raw));
  const base = Math.pow(10, exp);
  const f = raw / base;
  const niceF = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  const step = niceF * base;
  const ticks = [];
  const limit = Math.ceil(maxVal / step) * step;
  for (let v = 0; v <= limit + step * 1e-6; v += step) ticks.push(v);
  return ticks;
}

function shortDateLabel(ms, spanDays) {
  const d = new Date(ms);
  let opts;
  if (spanDays > 800) opts = { year: "numeric", month: "short", timeZone: "UTC" };
  else if (spanDays > 60) opts = { month: "short", year: "2-digit", timeZone: "UTC" };
  else opts = { day: "numeric", month: "short", timeZone: "UTC" };
  return d.toLocaleDateString("es", opts).replace(/\./g, "");
}

export function renderStarChart(container, datasets, { mode = "date", logscale = false } = {}) {
  container.innerHTML = "";
  const valid = (datasets || []).filter((d) => d && Array.isArray(d.records) && d.records.length);
  if (!valid.length) return;

  const series = valid.map((d) => {
    const pts = d.records
      .map((r) => ({ t: Date.parse(r.date), c: Number(r.count) || 0 }))
      .filter((p) => Number.isFinite(p.t))
      .sort((a, b) => a.t - b.t);
    const t0 = pts.length ? pts[0].t : 0;
    const xs = pts.map((p) => (mode === "timeline" ? (p.t - t0) / 864e5 : p.t));
    return { repo: d.repo, name: d.name || d.repo, color: d.color, pts, xs, t0 };
  }).filter((s) => s.pts.length);

  if (!series.length) return;

  let xMin = Infinity, xMax = -Infinity, maxC = 0;
  for (const s of series) {
    for (const x of s.xs) { if (x < xMin) xMin = x; if (x > xMax) xMax = x; }
    for (const p of s.pts) if (p.c > maxC) maxC = p.c;
  }
  const minSpan = mode === "timeline" ? 1 : 30 * 864e5;
  if (xMax - xMin < minSpan) {
    const mid = (xMax + xMin) / 2;
    xMin = mid - minSpan / 2;
    xMax = mid + minSpan / 2;
  } else {
    const pad = (xMax - xMin) * 0.02;
    xMin -= pad; xMax += pad;
  }

  const plotW = VB_W - M.left - M.right;
  const plotH = VB_H - M.top - M.bottom;
  const xScale = (x) => M.left + ((x - xMin) / (xMax - xMin)) * plotW;

  // eje Y
  let yTicks, yTop, yScale;
  if (logscale) {
    const maxExp = Math.max(1, Math.ceil(Math.log10(maxC + 1)));
    yTop = maxExp;
    yTicks = [{ v: 0, pos: 0, label: "0" }];
    for (let e = 1; e <= maxExp; e++) {
      const v = Math.pow(10, e);
      yTicks.push({ v, pos: Math.log10(v + 1), label: formatCompact(v) });
    }
    yScale = (c) => M.top + plotH - (Math.log10(c + 1) / yTop) * plotH;
  } else {
    const ticks = linearTicks(maxC, 4);
    yTop = ticks[ticks.length - 1] || 1;
    yTicks = ticks.map((v) => ({ v, pos: v, label: formatCompact(v) }));
    yScale = (c) => M.top + plotH - (c / yTop) * plotH;
  }

  // eje X
  const xTicks = mode === "timeline"
    ? linearTicks(xMax, 6).map((v) => ({ raw: v, label: `${Math.round(v)}d` }))
    : niceDateTicks(xMin, xMax, 6).map((t) => ({ raw: t, label: shortDateLabel(t, (xMax - xMin) / 864e5) }));

  const parts = [];
  parts.push(`<svg class="chart-svg" viewBox="0 0 ${VB_W} ${VB_H}" role="img" aria-label="Historial de estrellas de ${escapeHtml(series.map((s) => s.name).join(", "))}" preserveAspectRatio="xMidYMid meet">`);

  // grid horizontal + etiquetas Y
  for (const tk of yTicks) {
    const y = M.top + plotH - (tk.pos / yTop) * plotH;
    parts.push(`<line class="chart-grid" x1="${M.left}" x2="${M.left + plotW}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}"></line>`);
    parts.push(`<text class="chart-axis-label" x="${M.left - 10}" y="${(y + 4).toFixed(1)}" text-anchor="end">${escapeHtml(tk.label)}</text>`);
  }

  // grid vertical + etiquetas X
  for (const tk of xTicks) {
    const x = xScale(tk.raw);
    if (x < M.left - 1 || x > M.left + plotW + 1) continue;
    parts.push(`<line class="chart-grid chart-grid-v" x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${M.top}" y2="${M.top + plotH}"></line>`);
    parts.push(`<text class="chart-axis-label" x="${x.toFixed(1)}" y="${M.top + plotH + 22}" text-anchor="middle">${escapeHtml(tk.label)}</text>`);
  }

  // líneas
  for (const s of series) {
    let d = "";
    for (let i = 0; i < s.pts.length; i++) {
      const x = xScale(s.xs[i]);
      const y = yScale(s.pts[i].c);
      d += `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
      if (i < s.pts.length - 1) d += " ";
    }
    parts.push(`<path class="chart-line" d="${d}" fill="none" stroke="${s.color}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"></path>`);
    const li = s.pts.length - 1;
    parts.push(`<circle cx="${xScale(s.xs[li]).toFixed(1)}" cy="${yScale(s.pts[li].c).toFixed(1)}" r="3.5" fill="${s.color}" stroke="var(--surface, #fff)" stroke-width="1.5"></circle>`);
  }

  // hover
  parts.push(`<g class="chart-hover" visibility="hidden"><line class="chart-hover-line" x1="0" x2="0" y1="${M.top}" y2="${M.top + plotH}"></line>${series.map((s, i) => `<circle class="chart-hover-dot" data-series="${i}" r="4.5" fill="${s.color}" stroke="var(--surface, #fff)" stroke-width="1.5"></circle>`).join("")}</g>`);

  // títulos de ejes
  parts.push(`<text class="chart-axis-title" x="${M.left + plotW / 2}" y="${VB_H - 6}" text-anchor="middle">${mode === "timeline" ? "Días desde el primer dato" : "Fecha"}</text>`);
  parts.push(`<text class="chart-axis-title" x="16" y="${M.top + plotH / 2}" text-anchor="middle" transform="rotate(-90 16 ${M.top + plotH / 2})">Estrellas${logscale ? " (escala log)" : ""}</text>`);
  parts.push(`</svg>`);
  parts.push(`<div class="chart-tooltip" hidden></div>`);

  container.innerHTML = `<div class="chart-holder">${parts.join("")}</div>`;
  const holder = container.firstElementChild;
  const svg = holder.querySelector("svg");
  const tooltip = holder.querySelector(".chart-tooltip");
  const hoverG = svg.querySelector(".chart-hover");
  const hoverLine = svg.querySelector(".chart-hover-line");
  const hoverDots = [...svg.querySelectorAll(".chart-hover-dot")];

  const nearestIndex = (xs, target) => {
    let lo = 0, hi = xs.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (xs[mid] <= target) lo = mid; else hi = mid;
    }
    return Math.abs(xs[lo] - target) <= Math.abs(xs[hi] - target) ? lo : hi;
  };

  svg.addEventListener("pointermove", (ev) => {
    const rect = svg.getBoundingClientRect();
    if (!rect.width) return;
    const vx = ((ev.clientX - rect.left) / rect.width) * VB_W;
    if (vx < M.left - 4 || vx > M.left + plotW + 4) { hide(); return; }
    const clamped = Math.min(Math.max(vx, M.left), M.left + plotW);
    const xVal = xMin + ((clamped - M.left) / plotW) * (xMax - xMin);

    const rows = [];
    let snappedX = clamped;
    let headerText = "";
    series.forEach((s, i) => {
      const idx = nearestIndex(s.xs, xVal);
      const pt = s.pts[idx];
      const px = xScale(s.xs[idx]);
      const py = yScale(pt.c);
      snappedX = px; // última serie manda para la guía
      const dot = hoverDots[i];
      if (dot) { dot.setAttribute("cx", px.toFixed(1)); dot.setAttribute("cy", py.toFixed(1)); dot.setAttribute("visibility", "visible"); }
      rows.push({ name: s.name, color: s.color, count: pt.c, t: pt.t });
      if (i === 0) {
        headerText = mode === "timeline" ? `Día ${Math.max(0, Math.round(s.xs[idx]))}` : formatDate(new Date(pt.t).toISOString());
      }
    });
    hoverLine.setAttribute("x1", snappedX.toFixed(1));
    hoverLine.setAttribute("x2", snappedX.toFixed(1));
    hoverG.setAttribute("visibility", "visible");

    rows.sort((a, b) => b.count - a.count);
    tooltip.innerHTML = `<div class="tt-head">${escapeHtml(headerText)}</div>` + rows.map((r) =>
      `<div class="tt-row"><span class="tt-dot" style="background:${r.color}"></span><span class="tt-name">${escapeHtml(r.name)}</span><span class="tt-val">★ ${formatCompact(r.count)}</span></div>`
    ).join("");
    tooltip.hidden = false;
    const hRect = holder.getBoundingClientRect();
    const localX = ev.clientX - hRect.left;
    const localY = ev.clientY - hRect.top;
    const tipW = tooltip.offsetWidth || 220;
    const left = localX + 16 + tipW > hRect.width ? Math.max(8, localX - tipW - 16) : localX + 16;
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${Math.max(8, localY - 20)}px`;
  });

  function hide() {
    hoverG.setAttribute("visibility", "hidden");
    tooltip.hidden = true;
  }
  svg.addEventListener("pointerleave", hide);
}
