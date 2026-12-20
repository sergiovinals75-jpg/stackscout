// Prueba end-to-end con Chrome headless + CDP: servidor local, buscador de repos,
// flujo de necesidad (Shorts) y comparativa con gráfica real de GitHub.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BASE = "http://127.0.0.1:4173";
const CDP = "http://127.0.0.1:9223";
const SHOTS = path.join(ROOT, "analysis", "screenshots");
fs.mkdirSync(SHOTS, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(fn, timeout = 30000, label = "") {
  const t0 = Date.now();
  let lastErr;
  while (Date.now() - t0 < timeout) {
    try { const v = await fn(); if (v) return v; } catch (e) { lastErr = e; }
    await sleep(300);
  }
  throw new Error(`Timeout esperando ${label}${lastErr ? `: ${lastErr.message}` : ""}`);
}

const server = spawn(process.execPath, ["server.mjs", "4173"], { cwd: ROOT, stdio: "ignore" });
let ws;
let exitCode = 0;
try {
  await waitFor(async () => (await fetch(BASE)).ok, 6000, "servidor local");

  const tab = await fetch(`${CDP}/json/new?${encodeURIComponent("about:blank")}`, { method: "PUT" }).then((r) => r.json());
  ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let seq = 0;
  const pending = new Map();
  const pageErrors = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id) {
      const p = pending.get(msg.id);
      if (p) { pending.delete(msg.id); msg.error ? p.reject(new Error(msg.error.message)) : p.resolve(msg.result); }
      return;
    }
    if (msg.method === "Runtime.exceptionThrown") {
      pageErrors.push(`EXCEPTION: ${msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text}`);
    }
    if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") {
      pageErrors.push(`console.error: ${msg.params.args.map((a) => a.value ?? a.description).join(" ")}`);
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(`eval error: ${JSON.stringify(r.exceptionDetails).slice(0, 400)}`);
    return r.result.value;
  };
  const screenshot = async (name) => {
    const metrics = await send("Page.getLayoutMetrics");
    const cs = metrics.cssContentSize;
    const res = await send("Page.captureScreenshot", {
      format: "png", captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: 1280, height: Math.min(Math.max(cs.height, 800), 5200), scale: 1 },
    });
    const file = path.join(SHOTS, name);
    fs.writeFileSync(file, Buffer.from(res.data, "base64"));
    console.log(`  📸 ${name} (${Math.round(cs.height)}px alto)`);
  };
  const screenshotViewport = async (name) => {
    const res = await send("Page.captureScreenshot", { format: "png" });
    const file = path.join(SHOTS, name);
    fs.writeFileSync(file, Buffer.from(res.data, "base64"));
    console.log(`  📸 ${name} (viewport)`);
  };

  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 1700, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: BASE + "/" });

  // 1) Carga inicial
  await waitFor(() => evaluate(`document.querySelectorAll('#need-examples .chip-example').length >= 6`), 8000, "ejemplos");
  console.log("✔ app cargada, ejemplos renderizados");
  await screenshot("01-inicio.png");

  // 2) Buscador de repos: índice local + navegación con teclado
  await evaluate(`(() => { const i = document.getElementById('repo-search-input'); i.focus(); i.value = 'star-his'; i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
  await waitFor(() => evaluate(`(() => { const l = document.getElementById('repo-search-list'); return !l.hidden && l.querySelectorAll('li').length > 0; })()`), 8000, "dropdown de búsqueda");
  const opts = await evaluate(`[...document.querySelectorAll('#repo-search-list li .opt-name')].map((e) => e.textContent.trim())`);
  console.log("  sugerencias:", opts.slice(0, 4).join(" | "));
  if (!opts.some((o) => o.includes("star-history/star-history"))) throw new Error("star-history/star-history no está en sugerencias");
  await evaluate(`(() => { const i = document.getElementById('repo-search-input'); i.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })); i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return true; })()`);
  await waitFor(() => evaluate(`!document.getElementById('view-compare').hidden && document.querySelectorAll('#compare-chips .compare-chip').length >= 1`), 6000, "chip en comparativa");
  console.log("✔ búsqueda local + selección con teclado añade el repo a la comparativa");
  await waitFor(() => evaluate(`!!document.querySelector('#chart-wrap svg .chart-line')`), 45000, "gráfica con historial real");
  const chartInfo = await evaluate(`(() => { const svg = document.querySelector('#chart-wrap svg'); return { paths: svg.querySelectorAll('.chart-line').length, labels: [...svg.querySelectorAll('.chart-axis-label')].slice(0, 5).map((e) => e.textContent) }; })()`);
  console.log("  gráfica:", JSON.stringify(chartInfo));
  await screenshot("02-comparativa-un-repo.png");

  // 3) Necesidad: aplicación Android de cartas anime (caso del usuario):
  // primero se prueba el endpoint de búsqueda en vivo si no está en caché
  await evaluate(`document.getElementById('nav-need').click()`);
  await waitFor(() => evaluate(`!document.getElementById('view-need').hidden`), 3000, "vista necesidad");
  await evaluate(`(() => { const t = document.getElementById('need-input'); t.value = 'Quiero crear una aplicación Android de cartas anime'; t.dispatchEvent(new Event('input', { bubbles: true })); document.getElementById('need-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); return true; })()`);
  await waitFor(() => evaluate(`document.querySelectorAll('#plan-area .role-card').length >= 6`), 6000, "tarjetas de rol");
  const planTitle = await evaluate(`document.querySelector('#plan-area .plan-header h2')?.textContent.trim()`);
  console.log("  plan:", planTitle);
  await waitFor(() => evaluate(`(document.querySelectorAll('#plan-area .role-card .repo-card').length >= 6 || document.querySelectorAll('#plan-area .role-error').length > 0) && document.querySelectorAll('#plan-area .role-card.is-loading').length === 0`), 90000, "candidatos del plan");
  const planSummary = await evaluate(`(() => ({
    cards: document.querySelectorAll('#plan-area .role-card .repo-card').length,
    errors: [...document.querySelectorAll('#plan-area .role-error .role-message p')].map((e) => e.textContent),
    roles: [...document.querySelectorAll('#plan-area .role-card .repo-name')].map((e) => e.textContent.trim()),
    alts: document.querySelectorAll('#plan-area .alt-btn').length
  }))()`);
  console.log("  resultado plan:", JSON.stringify(planSummary));

  // 3b) Guía de construcción y brief para el agente de IA
  await waitFor(() => evaluate(`!!document.getElementById('build-guide')`), 5000, "guía de construcción");
  const guideInfo = await evaluate(`(() => {
    const brief = document.querySelector('#build-guide .brief-preview')?.textContent || '';
    return {
      usages: document.querySelectorAll('#plan-area .role-usage').length,
      hasRole: brief.includes('## Tu papel') && brief.includes('## Reglas de ejecución'),
      hasPrep: brief.includes('## Fase 0 — Preparación') && brief.includes('(agente)') && brief.includes('(humano · pídemelo)'),
      hasPlan: brief.includes('## Plan de construcción (ejecútalo en este orden)'),
      hasDone: brief.includes('## Definición de hecho'),
      briefLen: brief.length,
      briefHasRepos: brief.includes('https://github.com/'),
      briefNoPlaceholders: !brief.includes('{{'),
      firstHow: document.querySelector('#plan-area .usage-block p')?.textContent.slice(0, 90)
    };
  })()`);
  console.log("  guía:", JSON.stringify(guideInfo));
  await evaluate(`document.querySelector('#build-guide [data-action="copy-brief"]').click()`);
  await sleep(500);
  const copyToast = await evaluate(`document.querySelector('#toasts .toast')?.textContent || ''`);
  console.log("  toast copiar:", copyToast);
  await screenshot("03-necesidad-android-cartas.png");
  await evaluate(`document.getElementById('build-guide').scrollIntoView({ block: 'start' })`);
  await sleep(400);
  await screenshotViewport("06-guia-construccion.png");
  await evaluate(`window.scrollTo(0, 0)`);

  // 4) Añadir combo y comparar
  const comboBtn = await evaluate(`!!document.querySelector('#plan-area [data-action="add-combo"]:not(:disabled)')`);
  if (!comboBtn) throw new Error("No hay combo para añadir");
  await evaluate(`document.querySelector('#plan-area [data-action="add-combo"]').click()`);
  await waitFor(() => evaluate(`!document.getElementById('view-compare').hidden && document.querySelectorAll('#compare-chips .compare-chip').length >= 3`), 6000, "combo en comparativa");
  await waitFor(() => evaluate(`document.querySelectorAll('#chart-wrap svg .chart-line').length >= 2`), 90000, "gráfica multi-repo");
  // esperar un poco a que terminen de cargar los demás repos
  await sleep(6000);
  const compareSummary = await evaluate(`(() => ({
    chips: [...document.querySelectorAll('#compare-chips .compare-chip .chip-name')].map((e) => e.textContent.trim()),
    lines: document.querySelectorAll('#chart-wrap svg .chart-line').length,
    errors: [...document.querySelectorAll('#compare-errors .compare-error')].map((e) => e.textContent.replace(/\\s+/g, ' ').trim().slice(0, 150))
  }))()`);
  console.log("  comparativa:", JSON.stringify(compareSummary));
  await screenshot("04-comparativa-combo.png");

  // 5) Probar timeline + log y tooltip
  await evaluate(`document.getElementById('mode-timeline').click()`);
  await sleep(400);
  await evaluate(`(() => { const c = document.getElementById('log-toggle'); c.click(); return true; })()`);
  await sleep(400);
  const svgBox = await evaluate(`(() => { const r = document.querySelector('#chart-wrap svg').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`);
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: Math.round(svgBox.x + svgBox.w * 0.7), y: Math.round(svgBox.y + svgBox.h * 0.5) });
  await sleep(300);
  const tooltip = await evaluate(`(() => { const t = document.querySelector('.chart-tooltip'); return t && !t.hidden ? t.textContent.replace(/\\s+/g, ' ').trim().slice(0, 160) : null; })()`);
  console.log("  tooltip:", tooltip);
  await screenshot("05-comparativa-timeline-log.png");

  // 6) Hash compartible estilo star-history (compatibilidad)
  await send("Page.navigate", { url: BASE + "/#star-history/star-history&morluto/rea&type=date" });
  await waitFor(() => evaluate(`document.querySelectorAll('#compare-chips .compare-chip').length === 2`), 8000, "hash estilo star-history");
  console.log("✔ hash estilo star-history reconocido (2 repos)");

  if (pageErrors.length) {
    console.log("⚠ errores de página:", pageErrors.slice(0, 10));
  } else {
    console.log("✔ sin excepciones de página");
  }
  console.log("✔ E2E OK");
} catch (err) {
  exitCode = 1;
  console.error("✖ E2E FALLÓ:", err.message);
} finally {
  try { ws?.close(); } catch { /* */ }
  server.kill();
  setTimeout(() => process.exit(exitCode), 300);
}
