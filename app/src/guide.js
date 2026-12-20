// Genera el "Prompt maestro" autocontenido para un agente de IA (Claude Code, Cursor, Codex…):
// objetivo, stack, mapa de integración, preparación (clasificada agente/humano),
// plan de construcción por fases y definición de hecho.

import { formatNumber } from "./util.js";

const COPYLEFT = new Set(["GPL-2.0", "GPL-3.0", "AGPL-3.0", "LGPL-2.1", "LGPL-3.0", "MPL-2.0", "EUPL-1.2", "CC-BY-SA-4.0", "NOASSERTION"]);

export function languageHint(repo) {
  const lang = (repo.language || "").toLowerCase();
  const hay = `${repo.full_name} ${repo.description} ${(repo.topics || []).join(" ")}`.toLowerCase();
  if (/android|kotlin|compose/.test(hay) && lang === "kotlin") return "Añádelo como dependencia Gradle (Kotlin DSL) en el módulo `app` y sincroniza el proyecto.";
  if (lang === "kotlin" || lang === "java") return "Añade la dependencia Gradle/Maven que indique su README (o inclúyelo como módulo del proyecto).";
  if (lang === "typescript" || lang === "javascript") return "Instálalo con npm/pnpm según su README; fija la versión en `package.json`. Si es un servicio, levántalo con Docker o `npm start`.";
  if (lang === "python") return "Instálalo en un entorno virtual (pip/uv) siguiendo su README; si ofrece Docker, úsalo para evitar problemas de dependencias.";
  if (lang === "php") return "Sigue su instalación (Composer o imagen Docker) y configura la base de datos.";
  if (lang === "go" || lang === "rust") return "Puedes ejecutarlo como servicio (Docker/binario) o integrarlo por su API; revisa su README.";
  if (lang === "dart") return "Añádelo con `flutter pub add` y revisa su documentación.";
  if (lang === "c#" || lang === "c++") return "Revisa su README para integrarlo como librería o servicio externo.";
  return "Sigue las instrucciones de instalación de su README.";
}

export function licenseNote(repo) {
  if (!repo.license) return "Sin licencia detectada: antes de distribuir una app con este código, pide permiso o busca alternativa con licencia clara.";
  if (COPYLEFT.has(repo.license)) {
    return `Licencia ${repo.license} (copyleft): si distribuyes la app con este componente, revisa sus obligaciones (publicar cambios, avisos).`;
  }
  return "";
}

// Tareas que solo puede darte o decidir el humano (cuentas, claves, dinero, datos del negocio,
// decisiones de producto). El resto las ejecuta el agente.
const HUMAN_RULES = [
  /\b(cuenta|cuentas|credenciales?|oauth|api[ -]?key|contraseña|token)\b/i,
  /\bclaves?\s+(?:de\s+)?(api|acceso|servidor|backend|env)\b/i,
  /\bsdk\/clave\b/i,
  /\bapi de\b/i,
  /\bpasarela\b/i,
  /\b(google play console|proveedor de llm|proyecto (de )?firebase|firebase|google-services\.json|dominio|hosting|vps|servidor\/vps|bróker|broker|exchange)\b/i,
  /\bcrear el proyecto\b/i,
  /\b(datos legales|datos fiscales|rgpd|privacidad|cumplimiento|contenido inicial|planes? y precios|riesgo|activos|zonas de entrega|horarios|turnos|precios?|catálogo|datos o documentos|documentos base|voz por defecto|indicadores|parámetros|límites de riesgo|capital|tpv|tableta|impresora|porfolio)\b/i,
  /\bconfigurar (?:carta|menú|menu|mesas)\b/i,
  /\b(pasarme|darme|enviarme|facilitarme)\b/i,
  /\b(url|enlace)\b/i,
  /\b(fotos?|clips? propios?)\b/i,
  /\b(licencias?|derechos de autor|copyright|pol[ií]ticas?)\b/i,
  /\b(decidir|definir|elegir)\b/i,
];

export function classifyPrepTask(text) {
  return HUMAN_RULES.some((re) => re.test(text)) ? "humano" : "agente";
}

export function roleUsage(role, repo) {
  const howTo = role.howTo || `Pieza de apoyo para «${role.label}»: revisa su README y decide si construyes sobre ella o la usas como referencia.`;
  const youDo = role.youDo?.length
    ? role.youDo
    : ["Leer su README y su licencia.", "Instalarla o clonarla siguiendo sus instrucciones."];
  const notes = [];
  const lic = licenseNote(repo);
  if (lic) notes.push(lic);
  if (repo.homepage) notes.push(`Documentación / web oficial: ${repo.homepage}`);
  return { howTo, youDo, notes, install: languageHint(repo) };
}

export function buildGuide(needText, plan, picks) {
  // picks: [{ role, candidate }] (selectedCombo)
  const roles = picks.map(({ role, candidate }) => ({
    role,
    repo: candidate.repo,
    score: candidate.score,
    reasons: candidate.reasons,
    usage: roleUsage(role, candidate.repo),
    sourceTitle: role.sourceTitle,
  }));

  const allPrep = [];
  const add = (arr) => { for (const item of arr || []) if (item && !allPrep.includes(item)) allPrep.push(item); };
  add(plan.youNeed);
  for (const r of roles) add(r.usage.youDo);
  const prep = allPrep.map((text) => ({ text, who: classifyPrepTask(text) }));
  const prepAgent = prep.filter((p) => p.who === "agente").length;
  const prepHuman = prep.length - prepAgent;

  const byRoleId = new Map();
  for (const r of roles) byRoleId.set(`${r.role.source || ""}:${r.role.id}`, r);

  let steps;
  if (Array.isArray(plan.buildSteps) && plan.buildSteps.length) {
    steps = plan.buildSteps.map((tpl) => {
      const refs = [];
      const rendered = tpl.replace(/\{\{([^}]+)\}\}/g, (_, key) => {
        const hit = byRoleId.get(key) || roles.find((r) => r.role.id === key);
        if (!hit) return key;
        refs.push(hit.repo.full_name);
        return `**${hit.role.label}** (${hit.repo.full_name})`;
      });
      return { text: rendered, refs };
    });
  } else {
    steps = roles.map((r, i) => ({
      text: `Paso ${i + 1}: integra **${r.role.label}** con ${r.repo.full_name} y conéctalo con lo anterior.`,
      refs: [r.repo.full_name],
    }));
  }

  const brief = buildAgentBrief(needText, plan, roles, prep, steps);
  return { roles, youNeed: prep.map((p) => p.text), prep, prepAgent, prepHuman, steps, brief };
}

function shortDesc(repo) {
  const d = (repo.description || "").replace(/\s+/g, " ").trim();
  return d.length > 220 ? `${d.slice(0, 217)}…` : d;
}

export function buildAgentBrief(needText, plan, roles, prep, steps) {
  const humanCount = prep.filter((p) => p.who === "humano").length;
  const agentCount = prep.length - humanCount;
  const lines = [];
  lines.push(`# PROMPT MAESTRO — ${plan.title}`);
  lines.push("");
  lines.push("> Pega este prompt como primer mensaje en tu agente de IA (Claude Code, Cursor, Codex…). Está escrito para que lo ejecute de principio a fin.");
  lines.push("");
  lines.push("## Tu papel: agente director especializado");
  lines.push("Eres un agente de desarrollo autónomo con acceso a terminal y archivos y asumes el papel de **agente director especializado**: diriges la construcción completa del proyecto — planificas, ejecutas o delegas cada pieza, revisas el resultado y mantienes la coherencia del conjunto.");
  lines.push("");
  lines.push(`**Perfil especializado que debes aplicar:** ${plan.agentProfile || "Agente director especializado en el dominio del proyecto: investiga los estándares y buenas prácticas del sector y dirige la construcción."}`);
  lines.push("");
  lines.push("**Subagentes sugeridos** (si tu harness permite subagentes, créalos y delégalos por pieza o fase, revisando tú su resultado; si no, ejecútalos tú mismo en orden):");
  for (const r of roles) lines.push(`- ${r.role.label} → ${r.repo.full_name}`);
  lines.push("");
  lines.push("## Reglas de ejecución");
  lines.push("- Sigue las fases en orden. En pasos locales y reversibles (crear archivos, instalar dependencias, levantar servicios, ejecutar tests) NO me pidas confirmación: hazlos directamente.");
  lines.push("- Detente solo por algo que únicamente puedo darte o decidir yo (cuentas, claves/API keys, pagos, publicar): son las tareas marcadas como «humano» en la Fase 0. Pídemelas de forma concreta —qué necesitas, para qué y dónde se consigue— y espera.");
  lines.push("- Si alguna tarea marcada «humano» puedes resolverla sin mí, hazla; si alguna marcada «agente» necesita mi cuenta o permiso, pídemelo.");
  lines.push("- Antes de programar, lee el README y la documentación de cada repo del stack (enlaces abajo). No inventes APIs, versiones ni comandos.");
  lines.push("- Si un repo no encaja, está abandonado o su licencia es incompatible, propón una alternativa antes de sustituirlo y explica por qué.");
  lines.push("- Al terminar cada fase: resume qué hiciste, indica cómo ejecutarlo o probarlo y pasa a la siguiente. Si una prueba falla, corrígela antes de avanzar.");
  lines.push("- Nunca escribas claves ni datos sensibles en el código: usa `.env` y añade un `.env.example`.");
  lines.push("- Si la carpeta de trabajo está vacía, crea tú la estructura del proyecto (repositorio git incluido).");
  lines.push("- Ante una decisión de producto o diseño que no se pueda deducir, toma una opción razonable, anótala en el README y sigue.");
  lines.push("- Contenido de terceros: no copies vídeos, música, imágenes ni textos sin licencia. Si investigas referencias (tendencias, anuncios o proyectos que funcionan), imita solo la estructura o el formato y crea material propio o con licencia.");
  lines.push("");
  lines.push("## Objetivo");
  lines.push(`Quiero construir: «${String(needText || plan.title).trim()}».`);
  if (plan.summary) {
    lines.push("");
    lines.push(plan.summary);
  }
  lines.push("");
  lines.push(`## Stack elegido (${roles.length} repositorios de GitHub)`);
  lines.push("");
  lines.push("| Pieza | Repositorio | Para qué sirve en la app | Lenguaje | Licencia |");
  lines.push("| --- | --- | --- | --- | --- |");
  for (const r of roles) {
    const repo = r.repo;
    const uso = r.usage.howTo.replace(/\|/g, "/").replace(/\n/g, " ");
    lines.push(`| ${r.role.label} | [${repo.full_name}](${repo.html_url}) | ${uso} | ${repo.language || "—"} | ${repo.license || "sin licencia"} |`);
  }
  lines.push("");
  lines.push("## Mapa de integración (cómo encaja cada pieza)");
  roles.forEach((r, i) => {
    const repo = r.repo;
    lines.push("");
    lines.push(`### ${i + 1}. ${r.role.label} → ${repo.full_name}`);
    lines.push(`- **Uso en la app:** ${r.usage.howTo}`);
    if (shortDesc(repo)) lines.push(`- **Qué es:** ${shortDesc(repo)}`);
    lines.push(`- **Repo:** ${repo.html_url} · ★ ${formatNumber(repo.stargazers_count)} · ${repo.language || "lenguaje n/d"} · ${repo.license || "sin licencia"}`);
    lines.push(`- **Cómo se instala/integra:** ${r.usage.install}`);
    for (const n of r.usage.notes) lines.push(`- **Aviso:** ${n}`);
  });
  lines.push("");
  lines.push("## Fase 0 — Preparación (responsables)");
  lines.push(`Ejecuta tú las tareas «agente». Las «humano» solo puedo dártelas o decidirlas yo: pídemelas cuando las necesites y encárgate tú de la parte técnica. (${agentCount} para ti, ${humanCount} para mí.)`);
  for (const p of prep) {
    lines.push(`- [ ] (${p.who}${p.who === "humano" ? " · pídemelo" : ""}) ${p.text}`);
  }
  lines.push("");
  lines.push("## Plan de construcción (ejecútalo en este orden)");
  steps.forEach((s, i) => lines.push(`${i + 1}. ${s.text.replace(/\*\*/g, "")}`));
  lines.push("");
  lines.push("## Definición de hecho");
  lines.push("- El proyecto arranca en local siguiendo el README que escribas.");
  lines.push("- Cada pieza del stack está integrada y demostrada con una prueba concreta.");
  lines.push("- Todas las fases del plan están completadas y verificadas.");
  lines.push("- No hay claves ni datos sensibles en el código (solo `.env` y `.env.example`).");
  lines.push("");
  lines.push("## Checklist final del agente");
  lines.push("- [ ] README con instrucciones de instalación, ejecución y pruebas.");
  lines.push("- [ ] `.env.example` con todas las variables de entorno necesarias.");
  lines.push("- [ ] Prueba o verificación de cada pieza funcionando.");
  lines.push("- [ ] Lista de lo que queda pendiente y de lo que necesitas de mí.");
  lines.push("");
  lines.push("---");
  lines.push(`Generado por StackScout · plan: ${plan.title} · repos: ${roles.map((r) => r.repo.full_name).join(", ")}`);
  return lines.join("\n");
}
