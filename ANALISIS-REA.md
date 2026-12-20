# Análisis con REA de star-history.com

Fecha del análisis: 20 de diciembre de 2026.

Objetivo: usar el toolkit **REA** (`https://github.com/morluto/rea.git`) para inspeccionar
`https://www.star-history.com/` y documentar la **estructura de búsqueda de repositorios de GitHub**
que utiliza, de cara a construir una versión propia (StackScout) con la misma estructura pero
enfocada a **necesidades del usuario** ("quiero montar un estudio de Shorts", "necesito crear mi
propio bufete de abogados"…).

---

## 1. Cómo se usó REA

REA es un toolkit de ingeniería inversa (MCP + CLI) que, entre otras cosas, inspecciona páginas web
mediante Chrome DevTools Protocol (CDP) y analiza bundles JavaScript de forma estática.

1. Se clonó el repositorio en `tools/rea` (`git clone --depth 1 https://github.com/morluto/rea.git`).
2. REA 7.2.0 exige Node.js `^22.23.4 || ^24.22.1 || >=26.12.1`; el sistema tenía Node 24.18.0, así que
   se descargó un **Node 24.24.0 portable** en `tools/node24/` (sin tocar el Node global) y se lanzó
   `npx -y rea-agents@latest ...` con ese PATH.
3. Se abrió Chrome headless con CDP en el puerto 9222 sobre `https://www.star-history.com/`.
4. Comandos REA ejecutados (evidencias en `analysis/`):

| Comando | Resultado |
| --- | --- |
| `rea list-browser-targets http://127.0.0.1:9222 --json` | Target `61F4FB071BA96C625BDB163547312469` (página principal, Chrome 159). |
| `rea inspect-web-page http://127.0.0.1:9222 <target> --include-script-sources --include-json-body-shapes --observation-ms 1500 --json` | Evidencia completa de 1,89 MB (`analysis/page-capture.json` + caché de REA `ev_6aaebf...`). Inventarió 6 scripts, 11 recursos, DOM y metadatos. |
| `rea analyze-web-bundle http://127.0.0.1:9222 <target> --allowed-origins https://www.star-history.com --evidence_output analysis/bundle-evidence-full.json` | Análisis estático **parcial**: inventarió los 6 scripts e infirió el runtime **React** (`vendor_fingerprint`, confianza media). |

**Limitación encontrada con REA:** el bundle principal `assets/index-SM_VHW6u.js` (1.588.404 bytes
minificados) no completó el análisis estático de REA:
- 1.ª pasada: `analysis_timeout_ms` de 30 s agotado (`deadline`).
- 2.ª pasada con 240 s, 2048 MiB y hasta 300 s totales: `resource_constraint` —
  `javascript.member_mutation_alias_states` (límite por defecto 524.288 estados) y proyecciones
  conservadoras de referencias. Quedó `completeness.status = "partial"`, sin `endpoints` ni `routes`.

Por eso el detalle funcional se extrajo del **texto del script capturado por REA** (se descargó la
misma URL y se verificó el SHA-256 del recurso: `5cd05826…1a7032`, idéntico al del inventario de REA):
`analysis/index-SM_VHW6u.js`. Se contrastó además con el código fuente público de star-history
(`tools/star-history`, clon de `star-history/star-history`) para la versión Next.js anterior.

> Conclusión sobre REA: la captura pasiva por CDP (`list-browser-targets` + `inspect-web-page`) fue
> muy útil y suficiente para localizar los scripts y el dataset embebido; el analizador de bundles
> necesita subir presupuestos para un bundle de este tamaño.

---

## 2. Qué hace star-history.com (versión en vivo)

Es una SPA (Vite + React) con dos flujos principales: un **buscador de repos** que lleva a la página
`/{owner}/{repo}` y una **gráfica comparativa** de historial de estrellas. Todo el estado relevante
viaja en el hash de la URL.

### 2.1. Buscador de repositorios (estructura principal)

**a) Normalización de la entrada** (función `Cd` del bundle; misma lógica en la versión Next.js):

```js
const cv = /github\.com\/(\S*?\/\S*)/;
function jd(a) { return a.trim().toLowerCase(); }
function Cd(a) {
  let t = a.trim();
  if (!t) return "";
  const e = t.indexOf("#");
  if (e !== -1) t = t.slice(0, e);          // quita #ancla
  const r = t.match(cv);
  if (r?.[1]) t = r[1];                     // extrae owner/repo de una URL de GitHub
  const o = t.split("/").filter(Boolean);
  if (!o.length) return "";
  return jd(o.length === 1 ? `${o[0]}/${o[0]}` : `${o[0]}/${o[1]}`);
}
function be(a) { // {owner, repo}
  const t = jd(a), e = t.indexOf("/");
  return { owner: e === -1 ? t : t.slice(0, e), repo: e === -1 ? "" : t.slice(e + 1) };
}
```

Ejemplos: `star-history` → `star-history/star-history`; `facebook/react/tree/main` →
`facebook/react`; `https://github.com/a/b` → `a/b`; todo a minúsculas.

**b) Dataset local indexado**: el bundle incluye `JSON.parse('[...]')` con **13.290 repositorios**
`{ name, stars_total, rank }` ordenados por ranking (`#1 codecrafters-io/build-your-own-x` ★570.006
… `#13290` ★4), fechado el **19-dic-2026** (`kv="Dec 19, 2026"`). Es el mismo dataset que usa el
buscador de la cabecera; **no** se llama a la API de búsqueda de GitHub para las sugerencias.

**c) Scoring difuso** (función `XL`): búsqueda por subsecuencia sobre el nombre del repo, con bonus
por caracteres consecutivos:

```js
function XL(a, t) {                 // a = nombre del repo, t = consulta en minúsculas
  const e = a.toLowerCase(), r = [];
  let o = 0, l = 0, i = 0;
  for (let k = 0; k < t.length; k++) {
    const p = e.indexOf(t[k], o);
    if (p === -1) return null;      // no coincide
    l = r.length > 0 && p === r[r.length - 1] + 1 ? l + 1 : 1;
    i = Math.max(i, l);             // racha máxima de caracteres consecutivos
    r.push(p); o = p + 1;
  }
  const u = i * 100 - r[0] * 10 - (r[r.length - 1] - r[0]) - a.length * 0.1;
  return { indices: r, score: u };
}
```

Se aplica a los 13.290 repos, se ordena por `score` descendente y se muestran **los 8 mejores**
(`.sort(...).slice(0, 8)`), resaltando en negrita los caracteres que casan.

**d) Fila "no indexado"**: si el texto contiene `/` y al normalizarlo resulta un repo válido que no
está entre las sugerencias, se añade una fila extra:
`owner/repo — not indexed · Request to index →` (queda seleccionable con teclado).

**e) Teclado y accesibilidad**: `ArrowDown`/`ArrowUp` mueven el resaltado, `Enter` elige la opción
resaltada (o la fila "no indexado", o envía la entrada), `Escape` cierra, clic fuera cierra.
`role="listbox"`/`role="option"` con `aria-selected`. Al elegir, navega a `/{owner}/{repo}`.

*(En la versión Next.js del repo fuente, `NavInput.tsx` hacía el filtro simple
`name.toLowerCase().includes(query)` sobre `@gh-data/repos.json` con tope de 8; la versión en vivo
lo sustituyó por el scoring `XL`.)*

### 2.2. Entrada de varios repos para comparar (RepoInputer)

- Acepta **varios repos separados por comas**; cada uno se normaliza con `Cd`.
- Mantiene visibilidad por repo (mostrar/ocultar), evita duplicados y muestra avisos tipo
  "Repo X is already on the chart".
- Sincroniza el estado en el hash: `#owner/repo&owner2/repo2&type=date|timeline&logscale&legend=top-left|bottom-right`.
- El botón por defecto, si el campo está vacío, carga `star-history/star-history`.

### 2.3. Obtención del historial de estrellas (API de GitHub)

La versión en vivo llama **directamente desde el navegador** a `api.github.com` (CORS abierto):

1. `GET https://api.github.com/repos/{repo}` → `id`, `stargazers_count`, `created_at`,
   `owner.avatar_url`.
2. `GET https://api.github.com/repos/{repo}/stargazers/history?page=N` →
   array de buckets semanales `{ week, total, days:[7] }`; el número total de páginas se lee del
   header `Link` (`rel="last"`, con error si hay `rel="next"` sin `last`; si solo hay `rel="prev"`
   se devuelve la página actual).
3. Las páginas restantes se piden en **lotes de 5 en paralelo** (`ug = 5`), con reintentos
   `dg`: hasta **2 reintentos** ante `401/403/404/429`, espera `300 ms × (intento+1)`.
4. Verificación anti-desplazamiento (`walkShifted`): si `lastPage` difiere entre páginas o se repite
   una semana, se repite la captura completa una vez.
5. Clasificación de errores (`q4`): `401→token_invalid`, `404→not_found`, `429/403 con cabeceras de
   rate limit→rate_limit`, `403→forbidden`, `451→legal`, sin respuesta→`fetch_failed`.
6. Token personal **opcional** (cabecera `Authorization: token …`), guardado en el navegador; sin
   token GitHub limita a 60 peticiones/hora (core) y 10 búsquedas/minuto. Caché en memoria de hasta
   **50 repos** (LRU) y cabeceras de respuesta HTTP con `Cache-Control: public, max-age=60`.
7. Transformación a serie acumulada:
   - `OA(weeks)`: aplana y ordena por `week`, concatena `days` y recorta hasta hoy →
     `{ firstDay, daily[] }`; `c4` hace la suma acumulada.
   - `BA(history, createdAt, stargazersCount)`: inserta un punto 0 en `created_at` (o en el primer
     día con estrellas), muestrea como máximo ~`maxPoints` puntos de la curva acumulada y añade al
     final el `stargazers_count` real de hoy.

**Versión del repo fuente (Next.js, histórica)**: usaba
`GET /repos/{repo}/stargazers?per_page=100&page=N` con `Accept: application/vnd.github.v3.star+json`
(`starred_at`), leía también `Link` y **muestreaba** páginas si había más que `maxRequestAmount`
(`Math.round(i*pageCount/maxRequestAmount)-1`), más `getRepoStargazersCount`. La versión en vivo
usa el endpoint nuevo `/stargazers/history` (buckets semanales), mucho más económico.

### 2.4. Otros elementos del bundle observados

- Lista de "Top repos" semanal embebida (`dv`, con `rank_change`) y fecha `kv="Dec 19, 2026"`.
- Cliente GitHub con reintentos y errores tipificados (`reason`), diálogo de token, avatares de
  `avatars.githubusercontent.com`, exportación CSV/PNG, modo `Fecha`/`Timeline`, escala logarítmica.
- Endpoints públicos de la marca: `api.star-history.com/chart` y `/badge` (usados en READMEs).

---

## 3. Qué replica StackScout y qué cambia

| Pieza | star-history.com | StackScout (esta versión) |
| --- | --- | --- |
| Normalización de entrada | `Cd` / `be` | Idéntica (`app/src/search.js`: `normalizeRepoInput`, `parseRepoRef`) |
| Sugerencias | Dataset local 13.290 repos + scoring `XL` + top 8 + fila "no indexado" | Mismo dataset extraído (`app/data/repo-index.json`) y **mismo scoring** (`fuzzyScore`), top 8, fila "no indexado · Consultar en GitHub", teclado y ARIA |
| Añadir repos | Hash `#a/b&c/d&type=…&logscale` | Hash propio `#/comparar?repos=a,b&type=…&logscale=1` **y compatibilidad** con el hash estilo star-history |
| Historial de estrellas | `/repos/{repo}` + `/repos/{repo}/stargazers/history?page=N`, lotes de 5, `Link`, 2 reintentos, errores tipificados, token opcional | Misma secuencia (`app/src/github.js`), más caché local con TTL (búsqueda 12 h, repo 6 h, historial 24 h) |
| Serie acumulada | `OA` + `BA` (puntos 0 en creación, muestreo, punto final con estrellas reales) | `buildDailyHistory` + `buildStarRecords` (misma idea) |
| **Diferencia principal** | Buscas repos que ya conoces o comparas estrellas | **Buscas por necesidad**: "estudio de Shorts", "bufete de abogados"… → plan de piezas (roles), búsqueda en GitHub Search, puntuación, **combo de repos** con alternativas |
| API extra | — | `GET /search/repositories?q=…&sort=stars&order=desc` por cada rol (máx. 6 por plan, concurrencia 2, caché 12 h) |
| Prompt maestro | — | Por rol: cómo se usa el repo en tu app y qué tienes que hacer tú; un único **prompt maestro** autocontenido y ejecutable por un agente (objetivo, stack, mapa de integración, Fase 0 con tareas `agente`/`humano`, plan de construcción por fases, reglas de ejecución y definición de hecho), copiable/descargable (`app/src/guide.js`) |
| UI | Gráfica xkcd, páginas por repo | Dashboard propio en español, fondo blanco y texto negro: hero de necesidad, tarjetas de rol con explicación de uso, guía de construcción, combo, comparativa con tooltip, Timeline, escala log, CSV |

### Motor de necesidades (`app/src/domains.js` + `app/src/stack.js`)

- **12 dominios** con 6 roles cada uno: **vídeo promocional de producto (TikTok)** (ficha del
  producto vía Firecrawl, imagen-a-vídeo IA, presentador UGC con lip-sync, voz TTS, montaje del
  anuncio y publicación en TikTok; prioridad cuando se pide anuncio/publicidad/promocional), Shorts de YouTube, bufete de abogados, tienda online,
  agentes/IA, trading, **juego de cartas** (solo con señales de cartas/TCG/mazos: arte anime, mazos,
  colección, sobres…), **juego móvil 2D** (motor Godot/LibGDX, backend de juego tipo Nakama, arte y
  sprites, SFX, compras in-app Kotlin, analítica/errores) con `kindHints`: si detecta lucha
  («lucha», «street fighter», «pelea», «versus»…) adapta título, perfil y textos a un juego de
  lucha 2D (estados de combate, hitboxes, sprites de luchadores, SFX de golpes, pasos de combate);
  app móvil Android, web/SaaS, academia online, restaurante/hostelería. Cada dominio define un
  `agentProfile` (perfil de agente director especializado) que se inyecta siempre en el prompt
  maestro. Si la necesidad mezcla dos áreas se combinan (4 piezas del dominio principal + 2 del
  secundario); los dominios de juego absorben al móvil para no duplicar piezas.
- Si ninguna plantilla encaja se genera un **plan genérico** con las palabras clave del usuario
  (roles núcleo/interfaz/API/automatización/gestión con explicaciones concretas, pasos de
  investigación del dominio y su propio agente director especializado).
- Cada rol lanza 1–2 consultas a GitHub Search (solo usa la segunda si la primera devuelve < 3
  resultados), puntúa los candidatos (estrellas en escala log + **relevancia por palabras clave con
  más peso que las estrellas**, actividad reciente, licencia; penaliza archivados, sin lenguaje o sin
  licencia y coincidencias sin ningún término del rol) y elige hasta 4 opciones. Algunas consultas
  llevan calificador de lenguaje (`language:Kotlin` para UI Android).
- El **combo** evita repetir el mismo repo en dos roles y permite intercambiar por alternativas.
- **Prompt maestro** (`app/src/guide.js`): para cada rol seleccionado genera «cómo se usa en tu app»,
  «lo que tienes que hacer tú» (cuentas, claves, instalación), avisos de licencia y pista de
  integración según lenguaje; y compone **un único prompt autocontenido y ejecutable por un agente**
  (Claude Code, Cursor, Codex…): **Tu papel: agente director especializado** (siempre presente:
  perfil del dominio + responsabilidad de dirigir/delegar + subagentes sugeridos por pieza),
  Reglas de ejecución, Objetivo, tabla del stack, mapa de
  integración con enlaces y cómo instalar cada repo, **Fase 0 — Preparación** con cada tarea
  clasificada `(agente)` o `(humano · pídemelo)`, **Plan de construcción por fases** con los repos ya
  elegidos, Definición de hecho y checklist final (botones copiar / descargar `.md`). Las tareas se
  clasifican con reglas (`classifyPrepTask`): cuentas, claves, pagos, dominios, datos fiscales y
  decisiones son del humano; instalar, configurar, programar y probar son del agente.

---

## 4. Evidencias guardadas

- `tools/rea/` — clon de REA; `tools/node24/` — Node 24.24.0 portable.
- `tools/star-history/` — clon del repo fuente de star-history (referencia).
- `analysis/page-capture.json` — salida de `rea inspect-web-page` (resumen + referencia a evidencia).
- `analysis/bundle-result.json`, `analysis/bundle-result-full.json`,
  `analysis/bundle-evidence-full.json` — salidas de `rea analyze-web-bundle`.
- `analysis/index-SM_VHW6u.js` — bundle público analizado (SHA-256 `5cd05826…1a7032`).
- `analysis/star-history-indexed-repos.json` → copiado como `app/data/repo-index.json` (13.290 repos).
- `analysis/screenshots/` — capturas del E2E de StackScout.
- `scripts/e2e-check.mjs`, `scripts/unit-check.mjs`, `scripts/plan-check.mjs`,
  `scripts/query-probe.mjs`, `scripts/inspect-dataset.mjs`.
