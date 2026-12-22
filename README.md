# StackScout

**Encuentra los repositorios de GitHub que tu proyecto necesita.**

🌐 **App publicada:** <https://stackscout.es/> ·
código en <https://github.com/sergiovinals75-jpg/stackscout> ·
[política de privacidad](https://stackscout.es/privacidad.html)

Describe qué quieres construir (un estudio de Shorts de YouTube, tu propio bufete de abogados,
una tienda online, un juego Android de cartas anime, un agente de IA…) y StackScout te propone un
**stack combinado** de repositorios open source: una pieza recomendada por rol, alternativas, y el
**historial real de estrellas** de cada repo para compararlos. Para **cualquier** necesidad, el
prompt maestro incluye siempre un **agente director especializado** en ese dominio (perfil, cómo
dirige, subagentes sugeridos por pieza) y las herramientas/repos necesarios para esa especialización.

Nace de analizar [star-history.com](https://www.star-history.com/) con **REA**
(`https://github.com/morluto/rea`): mantiene la misma estructura de búsqueda de repositorios de
GitHub (normalización de entrada, índice local con scoring difuso, historial vía
`/repos/{repo}/stargazers/history`), pero cambia el enfoque: en vez de buscar repos que ya conoces,
**buscas por necesidad**. El análisis completo está en [`ANALISIS-REA.md`](./ANALISIS-REA.md).

![Comparativa de estrellas](analysis/screenshots/04-comparativa-combo.png)

## Cómo se usa

1. **Doble clic en `iniciar-stackscout.cmd`** (o `node server.mjs 4173 --open` desde esta carpeta).
   Se abre en `http://127.0.0.1:4173`. No hay que instalar dependencias; solo Node.js 22+.
2. En la portada escribe tu necesidad o pulsa un ejemplo (**Estudio de Shorts**, **Bufete de
   abogados**, **Tienda online**, **Agente de IA**, **Trading**, **App Android**).
3. StackScout detecta el dominio, muestra el **plan de búsqueda** (piezas del stack) y va
   rellenando cada rol con repositorios de GitHub, su puntuación y motivos. Puedes cambiar por una
   alternativa con un clic.
4. Cada tarjeta de rol te dice **cómo se usa ese repo en tu app** y **qué tienes que hacer tú**
   (cuentas, claves, instalación). Debajo tienes el **Prompt maestro**: un único texto autocontenido
   y ejecutable por un agente (Claude Code, Cursor, Codex…) que incluye **Tu papel: agente director
   especializado** (perfil del dominio y subagentes sugeridos por pieza), reglas de ejecución,
   objetivo, stack, mapa de integración, **Fase 0 — Preparación** con cada tarea marcada como
   `(agente)` o `(humano · pídemelo)` (cuentas, claves, pagos, decisiones), **plan de construcción
   por fases**, definición de hecho y checklist final. Botones para copiar o descargar `.md`; si
   cambias una alternativa, el prompt se regenera con el repo elegido.
5. Pulsa **Añadir combo a la comparativa** para ver el historial de estrellas de todas las piezas
   en una gráfica (modo Fecha / Timeline, escala logarítmica, tooltip al pasar el ratón y exportación
   CSV). El estado queda en el hash de la URL, así que puedes copiar el enlace.
6. Usa el **buscador de la cabecera** para añadir cualquier repo escribiendo `owner/repo`, un nombre
   suelto (`star-history` → `star-history/star-history`) o una URL de GitHub. Tiene autocompletado
   sobre 13.290 repos indexados con scoring difuso, navegación con flechas/Enter y una fila
   "no indexado · Consultar en GitHub" para repos que no estén en el índice.

### Límites de GitHub y token

Sin token, GitHub permite **60 peticiones/hora** (info + páginas de historial) y **10 búsquedas/minuto**.
StackScout lo explica en pantalla y reintenta cuando toca. Con el botón de la **llave** puedes pegar
un *token clásico* sin permisos (se guarda solo en tu navegador y solo se envía a `api.github.com`)
para subir el límite a 5.000 peticiones/hora. Las búsquedas se cachean 12 h, la info de repo 6 h y
el historial 24 h en `localStorage`.

## Estructura

```
app/
  index.html          UI (español, tema claro/oscuro)
  styles.css
  src/
    main.js           vistas, estado, rutas por hash, buscador global, comparativa
    github.js         cliente GitHub (search, repo, stargazers/history, lotes, reintentos, caché)
    search.js         normalización owner/repo/URL + scoring difuso (réplica de star-history)
    domains.js        catálogo de 12 dominios × 6 roles (incl. anuncio TikTok de producto, Juego de cartas y Juego móvil 2D con variante de lucha) con perfil de agente especializado, cómo se usa, qué hacer tú y pasos + plan genérico
    stack.js          ejecución del plan, puntuación de candidatos (relevancia + estrellas), combo
    guide.js          prompt maestro autocontenido para el agente de IA (preparación agente/humano, fases, reglas)
    chart.js          gráfica SVG de historial de estrellas (fecha/timeline, log, tooltip)
    ads.js            banners publicitarios de afiliado de Amazon (huecos top/bottom; cambiar campaña en CAMPAIGNS)
    util.js
  data/
    repo-index.json   índice local de 13.290 repos {name, stars_total, rank}
server.mjs            servidor estático mínimo (sin dependencias)
iniciar-stackscout.cmd
scripts/              comprobaciones: unit-check, e2e-check, plan-check, query-probe
analysis/             evidencias del análisis con REA (capturas, bundle, dataset, screenshots)
tools/                REA y star-history clonados + Node portable (material de análisis, se puede borrar)
```

## Pruebas

```bash
node scripts/unit-check.mjs                       # normalización, fuzzy, planes, historial, guía y brief
node scripts/plan-check.mjs "Necesito crear mi propio bufete de abogados"   # plan real contra GitHub
node scripts/e2e-guide-check.mjs                  # necesidad + guía + brief + tema blanco/negro (Chrome CDP :9223)
node scripts/e2e-check.mjs                        # navegador real completo, incluye gráfica (Chrome CDP :9223)
```

`e2e-check.mjs` levanta el servidor, abre la app en Chrome headless, prueba el buscador local con
teclado, lanza el plan de ejemplo «aplicación Android de cartas anime», comprueba el prompt maestro
(secciones, tareas agente/humano, actualización al cambiar alternativa), añade el combo y verifica
la gráfica (capturas en `analysis/screenshots/`).

La interfaz usa siempre **fondo blanco y texto negro** (sin tema oscuro automático).

## Publicar en internet (gratis, sin servidor propio)

La app es **100 % estática**: todo lo que necesita está en `app/` (HTML + CSS + JS + el índice
`data/repo-index.json`, 836 KB), sin build ni backend. Las llamadas a GitHub las hace el navegador
de cada visitante contra `api.github.com`, así que no hace falta servidor, base de datos ni claves.
Cualquier hosting estático sirve; opciones de más a menos recomendada:

### A) GitHub Pages (ya publicado ✅)

Repositorio público: <https://github.com/sergiovinals75-jpg/stackscout> — Pages activado con
`build_type: workflow`; el flujo `.github/workflows/pages.yml` publica la carpeta `app/` en cada
push a `main`. URL: **https://stackscout.es/** (dominio propio comprado en STRATO, configurado en
Pages → Custom domain; DNS: A `@` → 185.199.108.153 y CNAME `www` → sergiovinals75-jpg.github.io;
la antigua `https://sergiovinals75-jpg.github.io/stackscout/` redirige al dominio).
Para republicar tras un cambio: `git add -A && git commit -m "..." && git push` (~1 min).

### B) Cloudflare Pages (CDN mundial, sin límite de banda)

1. https://dash.cloudflare.com → **Workers & Pages → Create → Pages → Direct Upload**.
2. Sube la carpeta `app` (o `npx wrangler pages deploy app --project-name stackscout`).
3. Queda en `https://stackscout.pages.dev`; puedes renombrar el proyecto y añadir dominio propio.

### C) Netlify Drop (lo más rápido, sin git)

1. Entra en https://app.netlify.com/drop y arrastra la carpeta `app` a la página.
2. Te da una URL `https://<nombre>.netlify.app` al instante (Site settings → Change site name).

### A tener en cuenta al abrirse al público

- **Límite de la API de GitHub sin token:** 60 peticiones/hora **por IP de visitante** (cada visitante
  gasta su propia cuota, no una compartida) y 10 búsquedas/minuto. El botón de la llave permite pegar
  un token clásico sin permisos (se guarda solo en el navegador del visitante) para subir a 5.000/h.
- **Caché:** GitHub Pages y Cloudflare sirven gzip/brotli automáticamente; el índice de 836 KB baja
  comprimido (~250 KB). La app cachea en `localStorage` 12 h búsquedas, 6 h repos y 24 h historial.
- **SEO/compartir:** título, descripción y Open Graph ya están en `app/index.html`.

## Créditos

- Estructura de búsqueda e historial inspirada en [star-history](https://github.com/star-history/star-history)
  y en su sitio público; el dataset `app/data/repo-index.json` es el índice público de repos
  (nombre, estrellas, ranking) extraído del bundle de star-history.com el 20-dic-2026 y puede
  regenerarse con `scripts/inspect-dataset.mjs` a partir de un bundle descargado.
- Datos en vivo: API pública de GitHub.
- Análisis con [REA](https://github.com/morluto/rea) (MIT).
