// Capturas 16:9 (1600x900) de la app publicada para un post de X.
// Usa Chrome headless + CDP (sin dependencias; Node 22+ con WebSocket global).
// Uso: node scripts/capture-x.mjs [url]     (por defecto la URL publicada en GitHub Pages)

import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "capturas-x");
const URL_APP = process.argv[2] || "https://sergiovinals75-jpg.github.io/stackscout/";
const PORT = 9225;
const W = 1600, H = 900;
const CHROME = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
].find((p) => fs.existsSync(p));
if (!CHROME) throw new Error("No se encontro Chrome/Edge");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "ss-cdp-"));
fs.mkdirSync(OUT, { recursive: true });

const chrome = spawn(CHROME, [
  "--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  "--no-first-run", "--no-default-browser-check", "--disable-gpu", "--hide-scrollbars",
  `--window-size=${W},${H}`, "about:blank",
], { stdio: "ignore" });

async function waitCdp() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (r.ok) return;
    } catch { /* aun arrancando */ }
    await sleep(250);
  }
  throw new Error("CDP no responde");
}

class Cdp {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.pending = new Map();
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const r = await this.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || "eval error");
    return r.result?.value;
  }
  async shot(name) {
    const { data } = await this.send("Page.captureScreenshot", { format: "png" });
    const file = path.join(OUT, name);
    fs.writeFileSync(file, Buffer.from(data, "base64"));
    console.log("captura:", name, `${Math.round(fs.statSync(file).size / 1024)} KB`);
  }
  async waitFor(expr, timeoutMs, label) {
    const t0 = Date.now();
    while (Date.now() - t0 < timeoutMs) {
      if (await this.eval(expr)) return true;
      await sleep(400);
    }
    console.log(`  (timeout esperando: ${label})`);
    return false;
  }
}

try {
  await waitCdp();
  const tab = await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent("about:blank")}`, { method: "PUT" }).then((r) => r.json());
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.addEventListener("open", res); ws.addEventListener("error", rej); });
  const cdp = new Cdp(ws);
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await cdp.send("Page.navigate", { url: URL_APP });
  await cdp.waitFor(`document.readyState === "complete" && !!document.querySelector("#need-input")`, 20000, "carga");
  await sleep(1200);
  await cdp.shot("01-portada.png");

  // Escribe una necesidad y lanza el plan
  await cdp.eval(`(() => {
    const t = document.querySelector("#need-input");
    t.value = "Quiero montar un estudio de Shorts de YouTube con IA";
    t.dispatchEvent(new Event("input", { bubbles: true }));
    document.querySelector("#need-form").requestSubmit();
    return true;
  })()`);
  const ok = await cdp.waitFor(
    `(() => {
      const cards = document.querySelectorAll("#plan-area .role-card");
      return cards.length >= 6 && ![].some.call(cards, (c) => c.classList.contains("is-loading"));
    })()`, 90000, "plan completo");
  console.log("plan completo:", ok);
  await sleep(900);
  await cdp.eval(`window.scrollTo(0, 0); true`);
  await sleep(400);
  await cdp.shot("02-stack.png");

  // Guia / prompt maestro
  await cdp.eval(`(() => {
    const g = document.querySelector(".guide-head");
    if (g) { const y = g.getBoundingClientRect().top + window.scrollY - 90; window.scrollTo(0, y); }
    return !!g;
  })()`);
  await sleep(500);
  await cdp.shot("03-prompt-maestro.png");

  // Combo -> comparativa
  const clicked = await cdp.eval(`(() => {
    const b = document.querySelector('[data-action="add-combo"]');
    if (b && !b.disabled) { b.click(); return true; }
    return false;
  })()`);
  console.log("add-combo:", clicked);
  const chart = await cdp.waitFor(
    `(() => { const w = document.querySelector("#chart-wrap"); return w && !w.hidden && !!w.querySelector("svg path, svg polyline, svg circle"); })()`,
    90000, "grafica");
  await sleep(1500);
  await cdp.shot("04-comparativa.png");
  console.log("grafica lista:", chart);

  ws.close();
} finally {
  try { chrome.kill(); } catch { /* nada */ }
  await sleep(600);
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* nada */ }
}
