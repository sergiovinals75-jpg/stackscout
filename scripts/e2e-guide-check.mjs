// E2E centrado en: necesidad -> plan -> guía de construcción -> brief para agente IA -> tema blanco/negro.
// No usa el historial de estrellas (cupo core de GitHub), solo búsquedas.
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
  const screenshot = async (name, viewportOnly = false) => {
    let params = { format: "png" };
    if (!viewportOnly) {
      const metrics = await send("Page.getLayoutMetrics");
      const cs = metrics.cssContentSize;
      params = { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1280, height: Math.min(Math.max(cs.height, 800), 5200), scale: 1 } };
    }
    const res = await send("Page.captureScreenshot", params);
    fs.writeFileSync(path.join(SHOTS, name), Buffer.from(res.data, "base64"));
    console.log(`  📸 ${name}`);
  };

  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 1700, deviceScaleFactor: 1, mobile: false });
  // 1) Tema: incluso con el sistema en modo oscuro debe verse fondo blanco y texto negro
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] });
  await send("Page.navigate", { url: BASE + "/" });
  await waitFor(() => evaluate(`document.querySelectorAll('#need-examples .chip-example').length >= 6`), 8000, "app cargada");
  const theme = await evaluate(`(() => { const s = getComputedStyle(document.body); return { bg: s.backgroundColor, color: s.color, scheme: getComputedStyle(document.documentElement).colorScheme }; })()`);
  console.log("  tema (con prefers-color-scheme: dark):", JSON.stringify(theme));
  if (theme.bg !== "rgb(255, 255, 255)" || theme.color !== "rgb(0, 0, 0)") throw new Error("El tema no es fondo blanco / texto negro");

  // 2) Necesidad del usuario: juego Android de lucha 2D estilo retro
  await evaluate(`(() => { const t = document.getElementById('need-input'); t.value = 'Quiero un juego Android de lucha tipo Street Fighter en 2D estilo retro'; t.dispatchEvent(new Event('input', { bubbles: true })); document.getElementById('need-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); return true; })()`);
  await waitFor(() => evaluate(`document.querySelectorAll('#plan-area .role-card').length >= 6`), 6000, "tarjetas de rol");
  const planTitle = await evaluate(`document.querySelector('#plan-area .plan-header h2')?.textContent.trim()`);
  console.log("  plan:", planTitle);
  if (!/lucha/i.test(planTitle)) throw new Error("El plan de lucha no se detectó como juego de lucha 2D");
  await waitFor(() => evaluate(`(document.querySelectorAll('#plan-area .role-card .repo-card').length >= 6 || document.querySelectorAll('#plan-area .role-error').length > 0) && document.querySelectorAll('#plan-area .role-card.is-loading').length === 0`), 120000, "candidatos del plan");
  const planSummary = await evaluate(`(() => ({
    cards: document.querySelectorAll('#plan-area .role-card .repo-card').length,
    errors: [...document.querySelectorAll('#plan-area .role-error .role-message p')].map((e) => e.textContent),
    roles: [...document.querySelectorAll('#plan-area .role-card .repo-card')].map((card) => ({
      role: card.closest('.role-card').querySelector('h3')?.textContent.trim(),
      repo: card.querySelector('.repo-name')?.textContent.trim(),
      how: card.closest('.role-card').querySelector('.usage-block p')?.textContent.slice(0, 70),
      todo: card.closest('.role-card').querySelectorAll('.usage-todo li').length
    })),
    alts: document.querySelectorAll('#plan-area .alt-btn').length
  }))()`);
  console.log("  resultado plan:", JSON.stringify(planSummary, null, 1));

  // 3) Guía de construcción + brief
  await waitFor(() => evaluate(`!!document.getElementById('build-guide')`), 5000, "guía de construcción");
  const guideInfo = await evaluate(`(() => {
    const brief = document.querySelector('#build-guide .brief-preview')?.textContent || '';
    return {
      usages: document.querySelectorAll('#plan-area .role-usage').length,
      tags: [...document.querySelectorAll('#build-guide .plan-tags .tag')].map((e) => e.textContent.trim()),
      briefLen: brief.length,
      briefHead: brief.split(String.fromCharCode(10)).slice(0, 10).join(' | '),
      hasRole: brief.includes('## Tu papel: agente director especializado') && brief.includes('## Reglas de ejecución') && brief.includes('**Subagentes sugeridos**') && brief.includes('**Perfil especializado que debes aplicar:**'),
      hasPrep: brief.includes('## Fase 0 — Preparación') && brief.includes('(agente)') && brief.includes('(humano · pídemelo)'),
      hasPlan: brief.includes('## Plan de construcción (ejecútalo en este orden)'),
      hasDone: brief.includes('## Definición de hecho'),
      hasRepos: brief.includes('https://github.com/'),
      noPlaceholders: !brief.includes('{{'),
      noCards: !/cartas|mazos|sobres|anime/i.test(brief),
      hasFight: /lucha/i.test(brief) && brief.includes('hitboxes') && brief.includes('sprites'),
      prepAgent: (brief.match(/\\(agente\\)/g) || []).length,
      prepHuman: (brief.match(/\\(humano · pídemelo\\)/g) || []).length
    };
  })()`);
  console.log("  prompt maestro:", JSON.stringify(guideInfo, null, 1));
  if (guideInfo.usages !== 6 || !guideInfo.hasRole || !guideInfo.hasPrep || !guideInfo.hasPlan || !guideInfo.hasDone || !guideInfo.hasRepos || !guideInfo.noPlaceholders) {
    throw new Error("El prompt maestro está incompleto");
  }
  if (!guideInfo.noCards) throw new Error("El prompt de lucha menciona cartas/mazos/sobres/anime");
  if (!guideInfo.hasFight) throw new Error("El prompt de lucha no incluye textos de lucha (hitboxes/sprites)");
  if (guideInfo.prepAgent < 2 || guideInfo.prepHuman < 3) throw new Error("La clasificación agente/humano no es razonable");

  // 4) Copiar brief
  await evaluate(`document.querySelector('#build-guide [data-action="copy-brief"]').click()`);
  await sleep(500);
  const copyToast = await evaluate(`document.querySelector('#toasts .toast')?.textContent || ''`);
  console.log("  toast copiar:", copyToast);
  if (!/prompt/i.test(copyToast)) throw new Error("No apareció el aviso del prompt maestro");

  // 5) Cambiar una alternativa actualiza guía/brief
  const firstAlt = await evaluate(`document.querySelector('#plan-area .alt-btn')?.textContent.trim()`);
  await evaluate(`document.querySelector('#plan-area .alt-btn').click()`);
  await sleep(300);
  const afterSwap = await evaluate(`(() => {
    const brief = document.querySelector('#build-guide .brief-preview')?.textContent || '';
    const firstRepo = document.querySelector('#plan-area .role-card .repo-name')?.textContent.trim();
    return { firstRepo, briefMentions: brief.includes(firstRepo) };
  })()`);
  console.log("  tras cambiar alternativa:", firstAlt, "->", JSON.stringify(afterSwap));
  if (!afterSwap.briefMentions) throw new Error("El prompt maestro no se actualizó al cambiar la alternativa");

  await screenshot("03-necesidad-lucha-android.png");
  await evaluate(`document.getElementById('build-guide').scrollIntoView({ block: 'start' })`);
  await sleep(400);
  await screenshot("06-guia-construccion.png", true);

  if (pageErrors.length) console.log("⚠ errores de página:", pageErrors.slice(0, 10));
  else console.log("✔ sin excepciones de página");
  console.log("✔ E2E GUÍA OK");
} catch (err) {
  exitCode = 1;
  console.error("✖ E2E GUÍA FALLÓ:", err.message);
} finally {
  try { ws?.close(); } catch { /* */ }
  server.kill();
  setTimeout(() => process.exit(exitCode), 300);
}
