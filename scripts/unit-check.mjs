import assert from "node:assert/strict";
import fs from "node:fs";
import { normalizeRepoInput, parseRepoRef, isValidRepo, fuzzyScore, searchLocalIndex, notIndexedCandidate } from "../app/src/search.js";
import { buildSearchPlan, exampleNeeds } from "../app/src/domains.js";
import { buildStarRecords, buildDailyHistory, parseLinkLast, normalizeRepoItem } from "../app/src/github.js";
import { buildGuide } from "../app/src/guide.js";

// --- normalización estilo star-history ---
assert.equal(normalizeRepoInput("star-history"), "star-history/star-history");
assert.equal(normalizeRepoInput("  Star-History/Star-History "), "star-history/star-history");
assert.equal(normalizeRepoInput("https://github.com/facebook/react"), "facebook/react");
assert.equal(normalizeRepoInput("https://github.com/facebook/react/tree/main/packages"), "facebook/react");
assert.equal(normalizeRepoInput("foo/bar#readme"), "foo/bar");
assert.equal(normalizeRepoInput("foo/bar/baz"), "foo/bar");
assert.equal(normalizeRepoInput(""), "");
assert.deepEqual(parseRepoRef("star-history"), { owner: "star-history", repo: "star-history" });
assert.equal(isValidRepo("owner/repo"), true);
assert.equal(isValidRepo("not-a-repo"), false);

// --- fuzzy scoring / índice ---
const data = JSON.parse(fs.readFileSync(new URL("../app/data/repo-index.json", import.meta.url), "utf8"));
assert.equal(data.length, 13290);
const st = searchLocalIndex(data, "star-history", 8);
assert.ok(st.length > 0, "debe haber sugerencias para star-history");
assert.ok(st.some((s) => s.name === "star-history/star-history"), "star-history/star-history en sugerencias");
assert.ok(st.every((s, i) => i === 0 || s.score <= st[i - 1].score), "ordenado por score");
const score = fuzzyScore("star-history/star-history", "star-history");
assert.ok(score && score.indices.length === 12);
assert.equal(notIndexedCandidate(data, "owner/no-existe", []), "owner/no-existe");
assert.equal(notIndexedCandidate(data, "star-history", []), null);

// --- planes de búsqueda ---
const p1 = buildSearchPlan("Quiero montar un estudio de Shorts de YouTube");
assert.equal(p1.domains[0].id, "shorts");
assert.equal(p1.roles.length, 6);
assert.ok(p1.roles.some((r) => r.id === "video"));

const p2 = buildSearchPlan("Necesito crear mi propio bufete de abogados");
assert.equal(p2.domains[0].id, "legal");
assert.equal(p2.roles.length, 6);

const p3 = buildSearchPlan("Quiero montar una tienda online con un agente de IA");
assert.equal(p3.domains[0].id, "ecommerce");
assert.ok(p3.domains.some((d) => d.id === "ia"), "detecta dominio secundario IA");

const p4 = buildSearchPlan("Quiero reformar el jardín de casa");
assert.equal(p4.generic, true);
assert.ok(p4.roles.length >= 3);

for (const ex of exampleNeeds()) {
  const plan = buildSearchPlan(ex.text);
  assert.ok(plan && plan.roles.length > 0, `plan para ejemplo ${ex.label}`);
  assert.ok(plan.agentProfile && plan.agentProfile.length > 30, `perfil de agente especializado para ${ex.label}`);
}

// cualquier plan (especializado o genérico) genera un prompt maestro con agente director especializado
const genericPlan = buildSearchPlan("Quiero reformar el jardín de casa");
const genericBrief = buildGuide("Quiero reformar el jardín de casa", genericPlan, genericPlan.roles.map((role, i) => ({
  role, candidate: { repo: { full_name: `demo/g-${i}`, html_url: `https://github.com/demo/g-${i}`, description: "x", language: "Python", license: "MIT", stargazers_count: 50, topics: [], homepage: "" }, score: 50, reasons: [] },
}))).brief;
assert.ok(genericBrief.includes("## Tu papel: agente director especializado"));
assert.ok(genericBrief.includes("Agente director especializado en"));
assert.ok(genericBrief.includes("**Subagentes sugeridos**"));
assert.ok(genericBrief.includes("Investiga el dominio"));
assert.equal(buildSearchPlan(""), null);

// --- guía de construcción y brief para el agente ---
const planM = buildSearchPlan("Quiero crear una aplicación Android de cartas anime");
assert.equal(planM.domains[0].id, "cartas", "el ejemplo de cartas anime usa el dominio de juego de cartas");
assert.ok(planM.roles.some((r) => r.id === "motor"));
assert.ok(planM.roles.some((r) => r.id === "backend"));
assert.ok(planM.roles.some((r) => r.id === "arte"));
assert.ok(planM.roles.every((r) => r.howTo && r.youDo?.length >= 2), "cada rol explica uso y tareas del usuario");
assert.ok(planM.youNeed.length >= 3);
assert.ok(/juegos de cartas/i.test(planM.agentProfile), "perfil de agente especializado en juegos de cartas");

// una app Android normal sigue usando el dominio móvil
const planApp = buildSearchPlan("Quiero lanzar una app móvil Android con backend y notificaciones");
assert.equal(planApp.domains[0].id, "mobile");
assert.ok(/Desarrollador senior Android/.test(planApp.agentProfile));
const planRecetas = buildSearchPlan("Quiero una app Android de recetas de cocina");
assert.equal(planRecetas.domains[0].id, "mobile", "una app normal con 'android' no debe caer en juegos");

// un juego de cartas para Android también entra por el dominio de cartas
const planGame = buildSearchPlan("Quiero un juego de cartas para Android");
assert.equal(planGame.domains[0].id, "cartas");
assert.equal(planGame.roles.length, 6);

// juego de lucha 2D retro: dominio de juegos con variante de lucha, sin textos de cartas/anime
const needFight = "Quiero un juego Android de lucha tipo Street Fighter en 2D estilo retro";
const planFight = buildSearchPlan(needFight);
assert.equal(planFight.domains[0].id, "juegos");
assert.match(planFight.title, /lucha/i);
const fightText = JSON.stringify(planFight.roles) + planFight.summary + planFight.youNeed.join(" ") + planFight.buildSteps.join(" ");
assert.ok(!/cartas|mazos|sobres|anime/i.test(fightText), "el plan de lucha no debe mencionar cartas, mazos, sobres ni anime");
assert.ok(planFight.roles.find((r) => r.id === "motor").howTo.includes("hitboxes"));
assert.ok(planFight.roles.find((r) => r.id === "arte").howTo.includes("sprites"));
assert.ok(planFight.roles.find((r) => r.id === "audio").desc.toLowerCase().includes("golpes"));
assert.ok(planFight.buildSteps[0].includes("luchadores"));
const fightGuide = buildGuide(needFight, planFight, planFight.roles.map((role, i) => ({
  role,
  candidate: { repo: { full_name: `demo/f-${i}`, html_url: `https://github.com/demo/f-${i}`, description: "x", language: "Kotlin", license: "MIT", stargazers_count: 100, topics: [], homepage: "" }, score: 70, reasons: [] },
})));
assert.ok(/juego de lucha 2D/i.test(fightGuide.brief));
assert.ok(!/cartas|mazos|sobres|anime/i.test(fightGuide.brief), "el prompt de lucha no debe mencionar cartas, mazos, sobres ni anime");
assert.ok(fightGuide.brief.includes("hitboxes") && fightGuide.brief.includes("sprites"));
assert.ok(fightGuide.brief.includes("**Perfil especializado que debes aplicar:**"));

// vídeo promocional de producto para TikTok: dominio promo con pipeline completo
const needPromo = "Quiero un vídeo promocional para TikTok de mi producto";
const planPromo = buildSearchPlan(needPromo);
assert.equal(planPromo.domains[0].id, "promo");
assert.equal(planPromo.roles.length, 6);
for (const id of ["ficha", "ia_video", "avatar", "voz", "montaje", "publicar"]) {
  assert.ok(planPromo.roles.some((r) => r.id === id), `rol promo ${id}`);
}
assert.ok(/TikTok/.test(planPromo.agentProfile));
const promoGuide = buildGuide(needPromo, planPromo, planPromo.roles.map((role, i) => ({
  role,
  candidate: { repo: { full_name: `demo/p-${i}`, html_url: `https://github.com/demo/p-${i}`, description: "x", language: "Python", license: "MIT", stargazers_count: 100, topics: [], homepage: "" }, score: 70, reasons: [] },
})));
assert.ok(/no copies vídeos/i.test(promoGuide.brief), "regla de no copiar contenido de terceros");
assert.ok(promoGuide.prep.some((p) => p.who === "humano" && /fotos|producto|enlace/i.test(p.text)), "pide material del producto al humano");
assert.ok(promoGuide.prep.some((p) => p.who === "agente"));
assert.ok(!/cartas|mazos|sobres/i.test(promoGuide.brief));

// un anuncio para una tienda online manda al dominio promo (no al de ecommerce)
const planAnuncio = buildSearchPlan("Quiero un anuncio para mi tienda online");
assert.equal(planAnuncio.domains[0].id, "promo");
const fakeResults = planM.roles.map((role, i) => ({
  role, status: "done", error: null,
  candidates: [{
    repo: { full_name: `demo/repo-${i}`, html_url: `https://github.com/demo/repo-${i}`, description: "desc", language: "Kotlin", license: "MIT", stargazers_count: 100, topics: [] },
    score: 80, reasons: ["Popular"],
  }],
}));
const picks = planM.roles.map((role, i) => ({ role, candidate: fakeResults[i].candidates[0] }));
const guide = buildGuide("Quiero crear una aplicación Android de cartas anime", planM, picks);
assert.equal(guide.roles.length, planM.roles.length);
assert.ok(guide.prep.length >= 6, "preparativos globales + por rol");
assert.equal(guide.prepAgent + guide.prepHuman, guide.prep.length);
assert.ok(guide.prepHuman >= 3, "hay tareas que requieren al humano (cuentas, claves…)");
assert.ok(guide.prepAgent >= 2, "hay tareas que ejecuta el agente");
assert.ok(guide.steps.length >= 5 && guide.steps.length <= planM.roles.length + 2);
assert.ok(guide.steps.every((s) => !s.text.includes("{{")), "sin marcadores sin resolver");
assert.ok(guide.steps.some((s) => s.text.includes("demo/repo-")), "los pasos citan los repos elegidos");
assert.ok(guide.brief.startsWith("# PROMPT MAESTRO"));
assert.ok(guide.brief.includes("## Tu papel: agente director especializado"));
assert.ok(guide.brief.includes("**Perfil especializado que debes aplicar:**"));
assert.ok(guide.brief.includes("**Subagentes sugeridos**"));
assert.ok(guide.brief.includes("## Reglas de ejecución"));
assert.ok(guide.brief.includes("## Fase 0 — Preparación"));
assert.ok(guide.brief.includes("(agente)") && guide.brief.includes("(humano · pídemelo)"));
assert.ok(guide.brief.includes("## Plan de construcción (ejecútalo en este orden)"));
assert.ok(guide.brief.includes("## Definición de hecho"));
assert.ok(guide.brief.includes("https://github.com/demo/repo-0"));
assert.equal(guide.roles[0].usage.howTo, planM.roles[0].howTo);

// plan combinado (dominio principal + secundario)
const planComb = buildSearchPlan("Quiero montar una tienda online con un agente de IA");
assert.ok(planComb.roles.some((r) => r.source === "ecommerce") && planComb.roles.some((r) => r.source === "ia"));
assert.ok(planComb.buildSteps.every((s) => !/\{\{[^}]+\}\}/.test(s.replace(/\{\{[^}]+\}\}/g, (m) => {
  const key = m.slice(2, -2);
  return planComb.roles.some((r) => `${r.source}:${r.id}` === key) ? "" : m;
}))), "todos los marcadores del plan combinado existen en sus roles");
const guideComb = buildGuide("Quiero montar una tienda online con un agente de IA", planComb, planComb.roles.map((role, i) => ({ role, candidate: fakeResults[i % fakeResults.length].candidates[0] })));
assert.ok(guideComb.steps.every((s) => !s.text.includes("{{")));

// plan genérico
const planG = buildSearchPlan("Quiero reformar el jardín de casa");
assert.ok(planG.youNeed.length >= 2 && planG.buildSteps.length >= 3);
const guideG = buildGuide("Quiero reformar el jardín de casa", planG, planG.roles.map((role, i) => ({ role, candidate: fakeResults[i % fakeResults.length].candidates[0] })));
assert.ok(guideG.steps.every((s) => !s.text.includes("{{")));
assert.ok(guideG.brief.includes("# PROMPT MAESTRO"));
assert.ok(guideG.brief.includes("## Plan de construcción (ejecútalo en este orden)"));

// --- historial de estrellas ---
const weekMs = 86400e3;
const w0 = Date.UTC(2026, 10, 1); // 1 nov 2026 (domingo)
const weeks = [
  { week: w0 / 1000, total: 3, days: [1, 1, 1, 0, 0, 0, 0] },
  { week: (w0 + 7 * weekMs) / 1000, total: 4, days: [0, 2, 0, 0, 2, 0, 0] },
];
const dh = buildDailyHistory(weeks, new Date(Date.UTC(2026, 10, 12)));
assert.equal(dh.daily.length, 12); // 1..12 nov
assert.equal(dh.cumulative.at(-1), 7);
const recs = buildStarRecords(weeks, "2026-10-30T00:00:00Z", 9, new Date(Date.UTC(2026, 10, 12)));
assert.equal(recs[0].count, 0);
assert.equal(recs[0].date.slice(0, 10), "2026-10-30");
assert.equal(recs.at(-1).count, 9);
assert.ok(recs.at(-1).date.startsWith("2026-11-12"));
assert.ok(recs.every((r, i) => i === 0 || r.count >= recs[i - 1].count), "acumulativo");

assert.equal(parseLinkLast('<https://api.github.com/repositories/1/stargazers/history?page=2>; rel="next", <https://api.github.com/repositories/1/stargazers/history?page=20>; rel="last"', 1), 20);
assert.equal(parseLinkLast("", 1), 1);
assert.equal(parseLinkLast('<x?page=3>; rel="prev"', 5), 5);

const item = normalizeRepoItem({ id: 1, full_name: "a/b", owner: { login: "a", avatar_url: "u" }, stargazers_count: 5, license: { spdx_id: "MIT" }, topics: ["x"] });
assert.equal(item.license, "MIT");
assert.equal(item.stargazers_count, 5);

console.log("✔ unit-check OK");
