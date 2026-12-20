// Motor de "necesidad -> plan de búsqueda".
// Cada dominio tiene roles (piezas del stack) con búsquedas de GitHub, palabras clave para puntuar,
// cómo se usa cada pieza en la app (howTo), qué tiene que hacer el usuario (youDo),
// preparativos globales (youNeed) y orden de construcción (buildSteps con marcadores {{dominio:rol}}).

export const DOMAINS = [
  {
    id: "shorts",
    title: "Estudio de Shorts de YouTube",
    icon: "🎬",
    summary: "Monta un flujo completo para crear, publicar y medir Shorts: generación de vídeo, voz, subtítulos, edición, programación y analítica.",
    agentProfile: "Productor técnico de vídeo y automatización: Python, ffmpeg, APIs de LLM/TTS, pipelines reproducibles y publicación con OAuth. Prioriza scripts reproducibles y configuración por `.env`.",

    match: ["short", "shorts", "youtube", "reel", "tiktok", "video vertical", "videos verticales", "creador de contenido", "faceless", "viral", "clips"],
    youNeed: [
      "Python 3.10+ (o Docker) y ffmpeg instalados para las herramientas de vídeo y voz.",
      "Una clave de API de un proveedor de LLM (OpenAI, Gemini…) o GPU/cloud si el repo elegido lo pide.",
      "Cuentas de YouTube/TikTok/Instagram y, para publicar automáticamente, sus credenciales OAuth.",
    ],
    buildSteps: [
      "Prepara el entorno: Python/Node, ffmpeg y Docker si algún repo lo pide; crea un archivo `.env` con tus claves.",
      "Genera el vídeo: usa {{shorts:video}} para convertir un guion o texto en un Short.",
      "Añade voz con {{shorts:voz}} y subtítulos con {{shorts:subs}}.",
      "Monta y recorta el resultado con {{shorts:edicion}} en formato 9:16.",
      "Publica y programa en tus redes con {{shorts:publicar}}.",
      "Mide resultados con {{shorts:analitica}} y ajusta el contenido.",
    ],
    roles: [
      { id: "video", label: "Generación de vídeo", desc: "Crea Shorts desde un guion, texto o plantilla.", queries: ["shorts generator", "faceless video generator"], keywords: ["short", "shorts", "video", "generator", "faceless", "ai", "automation"],
        howTo: "Es el corazón del estudio: convierte una idea, guion o vídeo largo en un Short vertical (corta, añade voz/subtítulos y renderiza el MP4 final). Lo usas como paso del pipeline o desde su interfaz web.",
        youDo: ["Clonar el repo y seguir su README (instalación y modelo/LLM que use).", "Configurar las claves API en el archivo `.env` y probar un primer vídeo de prueba."] },
      { id: "voz", label: "Voz y narración (TTS)", desc: "Convierte el guion en voz con IA.", queries: ["text to speech", "tts voice cloning"], keywords: ["tts", "speech", "voice", "audio", "voz"],
        howTo: "Convierte el texto del guion en audio narrado (TTS) que después se mezcla con el vídeo; eliges la voz y guardas los WAV/MP3 generados.",
        youDo: ["Instalar el modelo TTS que indique el repo (algunos necesitan GPU o descargar pesos).", "Generar una muestra de voz y elegir la voz por defecto."] },
      { id: "subs", label: "Subtítulos y transcripción", desc: "Transcribe el audio y genera subtítulos animados.", queries: ["whisper subtitles", "subtitle generator"], keywords: ["whisper", "subtitle", "subtitles", "transcribe", "transcription", "caption"],
        howTo: "Transcribe el audio y genera los subtítulos (SRT/ASS o incrustados) del Short; también sirve para limpiar la voz y traducir.",
        youDo: ["Probar con un audio corto y revisar el idioma y el formato de salida.", "Ajustar el estilo de subtítulos a tu marca."] },
      { id: "edicion", label: "Edición y recorte de clips", desc: "Corta, monta y reencuadra vídeo a vertical.", queries: ["ai video clips", "auto video editor"], keywords: ["clip", "clips", "video", "editor", "editing", "cut", "shorts"],
        howTo: "Recibe los clips o el vídeo base y aplica los cortes, el reencuadre vertical 9:16, ganchos y texto en pantalla; puede ser tu editor automático o una referencia para montar con ffmpeg.",
        youDo: ["Probar el recorte automático con un vídeo largo real.", "Revisar el resultado y ajustar duración y encuadre."] },
      { id: "publicar", label: "Publicación y programación", desc: "Programa y publica en YouTube, TikTok o Instagram.", queries: ["social media scheduler", "social media automation"], keywords: ["social", "scheduler", "publish", "schedule", "post", "youtube", "tiktok", "instagram"],
        howTo: "Programa y publica los Shorts en YouTube Shorts, TikTok o Instagram con calendario y colas; lo conectas al final del pipeline.",
        youDo: ["Crear las credenciales OAuth/app de cada red social y guardarlas en `.env`.", "Desplegar el scheduler (Docker/self-hosted) si lo pide."] },
      { id: "analitica", label: "Analítica del canal", desc: "Mide vistas, retención y crecimiento.", queries: ["youtube analytics", "youtube dashboard"], keywords: ["analytics", "youtube", "stats", "metrics", "insights", "channel"],
        howTo: "Recoge vistas, retención y crecimiento del canal para decidir qué formato repetir; puede alimentar un panel o un informe semanal.",
        youDo: ["Conectar la API de YouTube Analytics o subir los datos manualmente.", "Definir las métricas que quieres vigilar."] },
    ],
  },
  {
    id: "legal",
    title: "Bufete de abogados",
    icon: "⚖️",
    summary: "Stack para un despacho legal: gestión de casos, contratos, CRM de clientes, facturación, IA legal y firma electrónica.",
    agentProfile: "Consultor técnico de software legal: despliegue self-hosted con Docker, integración entre archivo documental, CRM y facturación, permisos por usuario y protección de datos (RGPD).",

    match: ["abogad", "bufete", "despacho juridico", "juridico", "juridica", "legal", "law firm", "lawyer", "attorney", "notari"],
    youNeed: [
      "Un servidor/VPS o Docker para los servicios self-hosted (documentos, CRM, facturación…).",
      "Decidir qué se aloja en cloud gestionado y qué en self-hosted; definir quién administra.",
      "Cumplimiento RGPD: datos de clientes cifrados, control de accesos y política de conservación.",
    ],
    buildSteps: [
      "Modela lo básico: clientes, asuntos/expedientes y tipos de documento.",
      "Monta el archivo documental con {{legal:docs}} (sube plantillas y activa OCR).",
      "Da de alta clientes y oportunidades en {{legal:crm}}.",
      "Organiza asuntos y plazos en {{legal:casos}}.",
      "Conecta {{legal:facturacion}} para horas y facturas.",
      "Activa {{legal:firma}} para firmar documentos con clientes.",
      "Añade {{legal:ia}} como apoyo de búsqueda y redacción, revisando siempre lo que genere.",
    ],
    roles: [
      { id: "casos", label: "Gestión de casos y expedientes", desc: "Expedientes, plazos, tareas y seguimiento de asuntos.", queries: ["legal case management", "law firm management"], keywords: ["legal", "case", "law", "practice", "matter", "management"],
        howTo: "Es el registro central de asuntos: cada expediente con sus partes, plazos, tareas y documentos enlazados. Úsalo como fuente de verdad del despacho y conéctalo con CRM, documentos y facturación.",
        youDo: ["Instalar y configurar el sistema con su base de datos.", "Crear los tipos de expediente y flujos (civil, laboral, penal…)."] },
      { id: "docs", label: "Documentos y contratos", desc: "Repositorio documental, plantillas y contratos.", queries: ["document management system", "open source document management"], keywords: ["document", "documents", "dms", "management", "paperless", "contract", "archive", "scan"],
        howTo: "Archivo central de documentos: digitaliza y clasifica contratos, escrituras y escritos con OCR y etiquetas, buscables por cliente o asunto. Sustituye a las carpetas de Dropbox/Drive.",
        youDo: ["Instalar (Docker) o usar su versión cloud.", "Definir etiquetas/estructura y cargar las plantillas del despacho."] },
      { id: "crm", label: "CRM y captación de clientes", desc: "Contactos, oportunidades y entrada de nuevos clientes.", queries: ["open source crm", "client intake crm"], keywords: ["crm", "client", "customer", "lead", "intake", "contacts"],
        howTo: "Gestiona contactos, consultas de nuevos clientes y oportunidades: desde la primera llamada hasta el presupuesto aceptado.",
        youDo: ["Instalar el CRM y crear los embudos de captación.", "Importar contactos o conectar el formulario web."] },
      { id: "facturacion", label: "Facturación y control de horas", desc: "Registro de horas, presupuestos y facturas.", queries: ["open source invoicing", "invoicing time tracking"], keywords: ["invoice", "invoicing", "billing", "time", "tracking", "hours", "accounting", "expenses"],
        howTo: "Registra horas por asunto, emite facturas y lleva gastos; es la base para saber la rentabilidad de cada expediente.",
        youDo: ["Configurar datos fiscales, impuestos y numeración de facturas.", "Enlazar los clientes/asuntos que vengan del CRM."] },
      { id: "ia", label: "Asistente legal con IA", desc: "Búsqueda y redacción asistida sobre documentos y normativa.", queries: ["legal ai", "legal assistant ai"], keywords: ["legal", "ai", "llm", "assistant", "chatbot", "contract"],
        howTo: "Asistente para consultar normativa y documentos del despacho (RAG) y redactar borradores; se apoya en tu archivo documental y siempre requiere revisión humana.",
        youDo: ["Decidir qué documentos puede leer la IA y dónde se aloja el modelo.", "Revisar privacidad y permisos antes de subir datos reales de clientes."] },
      { id: "firma", label: "Firma electrónica", desc: "Firma y envío de documentos para clientes.", queries: ["open source e-signature", "document signing"], keywords: ["signature", "esignature", "e-signature", "sign", "document"],
        howTo: "Envía documentos para firma electrónica y guarda el certificado y la auditoría; se integra con tu archivo documental.",
        youDo: ["Instalar self-hosted o usar el cloud del repo.", "Configurar tu dominio de envío y las plantillas de firma."] },
    ],
  },
  {
    id: "ecommerce",
    title: "Tienda online",
    icon: "🛒",
    summary: "Stack de comercio electrónico: plataforma, pagos, inventario, CRM, analítica y atención al cliente.",
    agentProfile: "Desarrollador de comercio electrónico: catálogo y checkout, integración de pasarelas con webhooks, sincronización de stock y analítica de conversión.",

    match: ["tienda online", "ecommerce", "e-commerce", "comercio electronico", "dropshipping", "vender online", "marketplace", "shop online", "tienda"],
    youNeed: [
      "Dominio y hosting (o VPS/Docker) para la tienda y los servicios self-hosted.",
      "Cuenta de pasarela de pagos (Stripe, Mercado Pago, Redsys…) y sus claves.",
      "Datos legales y fiscales de la tienda: precios con IVA, envíos y devoluciones.",
    ],
    buildSteps: [
      "Elige el catálogo de productos y monta la tienda con {{ecommerce:plataforma}}.",
      "Conecta cobros con {{ecommerce:pagos}}.",
      "Controla stock y pedidos con {{ecommerce:inventario}}.",
      "Centraliza clientes y posventa con {{ecommerce:crm}}.",
      "Añade soporte/chat con {{ecommerce:atencion}}.",
      "Mide tráfico y conversión con {{ecommerce:analitica}}.",
    ],
    roles: [
      { id: "plataforma", label: "Plataforma de tienda", desc: "Catálogo, carrito y frontend de la tienda.", queries: ["headless ecommerce", "open source ecommerce"], keywords: ["ecommerce", "commerce", "shop", "store", "cart", "headless"],
        howTo: "Es el escaparate y el carrito: catálogo, fichas de producto, checkout y gestión de pedidos. Te da el frontend (headless o tema) sobre el que personalizas tu marca.",
        youDo: ["Instalar/desplegar la plataforma y cargar los primeros productos.", "Personalizar plantilla, moneda e impuestos."] },
      { id: "pagos", label: "Pagos", desc: "Pasarela de pago, checkout y suscripciones.", queries: ["payment gateway", "payment processing"], keywords: ["payment", "payments", "gateway", "checkout", "stripe"],
        howTo: "Procesa tarjetas, wallets y suscripciones; conecta el checkout con tu pasarela y gestiona los webhooks de confirmación.",
        youDo: ["Abrir cuenta en la pasarela y copiar las claves API al `.env`.", "Configurar métodos de pago y moneda."] },
      { id: "inventario", label: "Inventario y almacén", desc: "Stock, productos, pedidos y almacén.", queries: ["inventory management", "warehouse management"], keywords: ["inventory", "stock", "warehouse", "pos", "products"],
        howTo: "Controla stock, almacén, proveedores y preparación de pedidos; se sincroniza con la tienda para no vender lo que no tienes.",
        youDo: ["Dar de alta almacenes y productos.", "Definir alertas de stock mínimo."] },
      { id: "crm", label: "CRM y clientes", desc: "Clientes, oportunidades y posventa.", queries: ["open source crm", "customer management"], keywords: ["crm", "customer", "lead", "contacts", "sales"],
        howTo: "Guarda clientes, oportunidades y seguimiento posventa; útil para campañas y recuperación de carritos.",
        youDo: ["Instalar el CRM y crear las etapas del cliente.", "Conectar o importar los clientes de la tienda."] },
      { id: "analitica", label: "Analítica web", desc: "Tráfico, conversión y comportamiento.", queries: ["open source web analytics", "product analytics"], keywords: ["analytics", "web", "stats", "tracking", "insights"],
        howTo: "Mide visitas, origen del tráfico, conversión y comportamiento con un panel propio y respetuoso con la privacidad.",
        youDo: ["Desplegar la herramienta y añadir su script a la tienda.", "Definir objetivos/eventos (compra, alta, carrito)."] },
      { id: "atencion", label: "Atención al cliente", desc: "Chat, tickets y soporte.", queries: ["open source helpdesk", "customer support chat"], keywords: ["helpdesk", "support", "chat", "ticket", "customer"],
        howTo: "Canal de chat/tickets para dudas de pedidos y posventa; centraliza la bandeja de entrada con tu web, email y mensajería.",
        youDo: ["Instalar el helpdesk y configurar canales (web, email…).", "Crear respuestas rápidas y horarios de atención."] },
    ],
  },
  {
    id: "ia",
    title: "Agentes y asistentes de IA",
    icon: "🤖",
    summary: "Piezas para construir agentes y chatbots: framework, RAG, interfaz de chat, orquestación, observabilidad e integraciones.",
    agentProfile: "Ingeniero de aplicaciones LLM/agentes: RAG, herramientas, evaluación, control de costes y manejo seguro de claves; despliegue reproducible con Docker.",

    match: ["inteligencia artificial", "=ia", "=ai", "agente", "agent", "chatbot", "=llm", "=rag", "asistente virtual", "=gpt", "automatizacion con ia"],
    youNeed: [
      "Claves de API de los modelos que vayas a usar (OpenAI, Anthropic, Gemini…) o una GPU/servidor para modelos locales.",
      "Datos o documentos que quieras indexar (PDF, web, base de datos) para el RAG.",
      "Decidir dónde se despliega (local, VPS o cloud) y la política de privacidad de los datos.",
    ],
    buildSteps: [
      "Elige el modelo/proveedor LLM y prepara las claves en `.env`.",
      "Monta el esqueleto del agente con {{ia:agentes}}.",
      "Conecta tus documentos con {{ia:rag}} (ingesta, embeddings, búsqueda).",
      "Añade herramientas e integraciones con {{ia:integraciones}}.",
      "Construye la interfaz de chat con {{ia:chatui}}.",
      "Automatiza flujos con {{ia:workflows}} y mide con {{ia:observabilidad}}.",
    ],
    roles: [
      { id: "agentes", label: "Framework de agentes", desc: "Base para construir agentes autónomos y herramientas.", queries: ["ai agent framework", "multi agent framework"], keywords: ["agent", "agents", "ai", "llm", "framework", "autonomous"],
        howTo: "Es el esqueleto del agente: define herramientas, memoria, planes y el bucle de razonamiento. Construyes tu asistente encima de su API.",
        youDo: ["Instalar el framework y crear el proyecto.", "Definir las herramientas propias (consultar pedidos, buscar productos…)."] },
      { id: "rag", label: "RAG y base vectorial", desc: "Búsqueda semántica sobre tus documentos.", queries: ["rag vector database", "rag framework"], keywords: ["rag", "vector", "embedding", "retrieval", "database", "search"],
        howTo: "Indexa tus documentos y responde con citas: ingesta, troceado, embeddings y búsqueda vectorial. Es lo que da conocimiento privado al agente.",
        youDo: ["Reunir y limpiar los documentos base.", "Elegir modelo de embeddings y desplegar la base vectorial."] },
      { id: "chatui", label: "Interfaz de chat", desc: "UI lista para conversar con tus modelos.", queries: ["llm chat ui", "chatbot ui"], keywords: ["chat", "ui", "chatbot", "llm", "interface", "web"],
        howTo: "Interfaz web lista para conversar con tu modelo/agente, con historial y streaming; puede ser el frontend de tu producto.",
        youDo: ["Configurar la URL del backend y el modelo.", "Personalizar marca y permisos de acceso."] },
      { id: "workflows", label: "Orquestación y automatización", desc: "Flujos, pipelines y herramientas conectadas.", queries: ["llm workflow", "ai workflow automation"], keywords: ["workflow", "automation", "orchestration", "pipeline", "llm", "ai"],
        howTo: "Puentea el LLM con pasos, APIs y disparadores (cron, webhooks) para orquestar procesos largos sin escribir código.",
        youDo: ["Desplegar el motor (Docker) y crear el primer flujo.", "Conectar las credenciales de los servicios implicados."] },
      { id: "observabilidad", label: "Observabilidad y evaluación", desc: "Trazas, evals y monitorización de LLM.", queries: ["llm observability", "llm evaluation"], keywords: ["observability", "evaluation", "evals", "tracing", "monitoring", "llm"],
        howTo: "Registra trazas, costes y evaluaciones de cada conversación para depurar y mejorar el agente.",
        youDo: ["Añadir su SDK/clave al backend del agente.", "Definir métricas de calidad y coste."] },
      { id: "integraciones", label: "Conectores y herramientas (MCP)", desc: "Servidores MCP, herramientas y conectores para agentes.", queries: ["mcp server", "ai tools integrations"], keywords: ["mcp", "tools", "integrations", "api", "connectors", "plugins"],
        howTo: "Amplía el agente con herramientas externas (servidores MCP, conectores de Gmail, Notion, bases de datos…).",
        youDo: ["Revisar qué herramientas existen y cuáles necesitas.", "Configurar credenciales y permisos mínimos de cada conector."] },
    ],
  },
  {
    id: "trading",
    title: "Trading e inversión",
    icon: "📈",
    summary: "Stack para operar e investigar mercados: datos, backtesting, bots, gráficos, cartera y análisis técnico.",
    agentProfile: "Ingeniero cuantitativo: descarga y limpieza de datos, backtesting sin sesgos (comisiones, slippage), gestión de riesgo y ejecución primero en paper/testnet.",

    match: ["trading", "bolsa", "inversion", "inversiones", "finanzas", "cripto", "crypto", "bitcoin", "tradingview", "backtest", "forex"],
    youNeed: [
      "Cuenta y claves API de un bróker/exchange (para probar, usa testnet o paper trading).",
      "Fuente de datos de mercado (API gratuita o de pago) y los activos que quieres seguir.",
      "Python 3.10+ o Docker; y reglas claras de riesgo (no operar con dinero que no puedas perder).",
    ],
    buildSteps: [
      "Conecta la fuente de datos con {{trading:datos}}.",
      "Investiga y valida estrategias con {{trading:backtesting}} y {{trading:analisis}}.",
      "Automatiza la ejecución con {{trading:bots}} (primero en paper/testnet).",
      "Visualiza precios y señales con {{trading:graficos}}.",
      "Sigue la cartera y resultados con {{trading:cartera}}.",
    ],
    roles: [
      { id: "datos", label: "Datos de mercado", desc: "Precios, velas, fundamentales y APIs.", queries: ["market data api", "stock market data"], keywords: ["market", "data", "stock", "crypto", "price", "api", "financial"],
        howTo: "Descarga velas (OHLCV), fundamentales o tick data y los normaliza para el resto del sistema.",
        youDo: ["Elegir la fuente de datos y obtener su API key si la necesita.", "Definir los activos y temporalidades a seguir."] },
      { id: "backtesting", label: "Backtesting", desc: "Prueba estrategias con datos históricos.", queries: ["trading backtesting", "backtesting framework"], keywords: ["backtest", "backtesting", "trading", "strategy", "quant"],
        howTo: "Simula tu estrategia con datos históricos y calcula rentabilidad, drawdown y comisiones antes de arriesgar dinero.",
        youDo: ["Cargar datos históricos reales del activo.", "Definir reglas de entrada/salida y costes (comisiones, spread, slippage)."] },
      { id: "bots", label: "Bots y ejecución", desc: "Automatiza órdenes en exchanges y brókers.", queries: ["trading bot", "crypto trading bot"], keywords: ["bot", "trading", "exchange", "crypto", "automated", "strategy"],
        howTo: "Ejecuta órdenes automáticamente en el exchange según tu estrategia, con gestión de riesgo y registros.",
        youDo: ["Crear API keys con permisos mínimos y activar testnet/paper trading.", "Configurar el par/activo, capital y límites de riesgo."] },
      { id: "graficos", label: "Gráficos financieros", desc: "Velas, indicadores y visualización interactiva.", queries: ["financial charting", "trading charts"], keywords: ["chart", "charts", "charting", "financial", "candlestick", "trading"],
        howTo: "Visualiza velas, indicadores y tus señales en gráficos interactivos que puedes incrustar en tu panel.",
        youDo: ["Añadir el componente a tu panel y conectar la fuente de datos.", "Elegir indicadores y colores."] },
      { id: "cartera", label: "Cartera y seguimiento", desc: "Posiciones, rendimiento y patrimonio.", queries: ["portfolio tracker", "investment tracker"], keywords: ["portfolio", "tracker", "investment", "stocks", "assets"],
        howTo: "Consolida posiciones, operaciones y rentabilidad histórica para ver cómo evoluciona tu dinero.",
        youDo: ["Importar operaciones o conectar las del bróker.", "Definir activos y moneda base."] },
      { id: "analisis", label: "Análisis e indicadores", desc: "Indicadores técnicos, señales y análisis.", queries: ["technical analysis indicators", "stock analysis"], keywords: ["analysis", "indicators", "technical", "stock", "signal"],
        howTo: "Calcula indicadores técnicos, señales o puntuaciones para filtrar entradas y salidas.",
        youDo: ["Elegir los indicadores y parámetros de tu estrategia.", "Validar las señales contra el backtesting."] },
    ],
  },
  {
    id: "promo",
    title: "Vídeo promocional de producto (TikTok)",
    icon: "🎯",
    summary: "Pipeline para crear un anuncio vertical de producto sin copiar a nadie: ficha del producto, imagen-a-vídeo con IA a partir de tus fotos, presentador UGC opcional, voz, montaje con subtítulos y publicación en TikTok.",
    agentProfile: "Director creativo y editor de anuncios de producto para TikTok: guiones con hook en 2 segundos, montaje vertical 9:16 con subtítulos dinámicos y cortes cada 1–2 s, imagen-a-vídeo y avatares UGC con IA, música con licencia y cumplimiento de derechos de autor y de las políticas de TikTok (contenido original, publicidad honesta).",
    match: ["video promocional", "promocional", "anuncio", "anuncios", "publicidad", "ugc", "video de producto", "reel de producto", "spot publicitario", "video publicitario", "tiktok ads", "promo de producto", "video de venta"],
    youNeed: [
      "El producto: nombre, enlace de la tienda o landing, precio y oferta, público objetivo y tono (UGC, testimonial, unboxing…).",
      "Material propio del producto: 3–5 fotos o, mejor, un clip de 5–10 s usándolo o mostrándolo (hecho con el móvil vale).",
      "GPU o cuenta cloud para los modelos de vídeo/avatar IA; y acceso a tu cuenta de TikTok.",
      "Revisa derechos y políticas de TikTok: contenido original, música con licencia (Biblioteca Comercial de TikTok o música propia/CC0) y sin promesas falsas.",
    ],
    buildSteps: [
      "Recopila la ficha del producto con {{promo:ficha}} (enlace + lo que te doy yo), define oferta, público y tono, y redacta 3 hooks de 2 segundos, un guion de 15–30 s y el CTA.",
      "Genera b-roll a partir de las fotos/clips del producto con {{promo:ia_video}}: planos de 2–4 s en vertical 9:16.",
      "Crea la voz en off con {{promo:voz}} y, si el formato es UGC, el presentador con {{promo:avatar}} usando esa misma voz.",
      "Monta el vídeo final con {{promo:montaje}}: cortes cada 1–2 s, subtítulos dinámicos, música con licencia y CTA.",
      "Crea 2–3 variantes con hooks distintos y revisa que todo el material sea propio o con licencia: no copies vídeos de otros creadores.",
      "Publica o programa el vídeo con {{promo:publicar}} y mide el resultado en TikTok.",
    ],
    roles: [
      { id: "ficha", label: "Ficha del producto (enlace → datos y fotos)", desc: "Extrae de la web del producto título, ventajas, precio y fotos.", queries: ["firecrawl", "crawl4ai"], keywords: ["scrape", "scraper", "crawl", "extract", "markdown", "web", "data", "llm", "agent"],
        howTo: "Lee el enlace del producto (tienda o landing) y extrae en texto plano título, descripción, precio, ventajas, opiniones y fotos: la materia prima del guion y del montaje. También puedes darme tú los datos a mano.",
        youDo: ["Desplegar la herramienta (Docker) o conseguir su API key.", "Pasarme el enlace del producto o sus datos y 3–5 fotos/clips propios."] },
      { id: "ia_video", label: "Imagen a vídeo con IA (b-roll)", desc: "Convierte fotos del producto en clips verticales con movimiento.", queries: ["image to video ai", "wan2.1"], keywords: ["image", "video", "generation", "diffusion", "ai", "wan", "ltx", "cogvideo", "animate"],
        howTo: "Convierte tus fotos del producto en planos de vídeo cortos (2–4 s) con movimiento de cámara, luz y fondo; así el anuncio no se queda en fotos estáticas. También crea escenas de contexto alrededor del producto.",
        youDo: ["Tener GPU o usar una versión cloud (los modelos de vídeo consumen VRAM).", "Elegir 2–4 fotos del producto bien iluminadas y confirmar que las puedes usar."] },
      { id: "avatar", label: "Presentador UGC con IA (lip-sync)", desc: "Pone tu guion en boca de una persona o avatar, estilo UGC.", queries: ["lip sync", "talking avatar"], keywords: ["lip", "sync", "talking", "avatar", "face", "animation", "video", "audio"], languages: ["Python"],
        howTo: "Pone tu guion en boca de un presentador (una foto o grabación tuya, o un avatar generado) con sincronía de labios, estilo UGC de TikTok. Es opcional si prefieres vídeo solo de producto con voz en off.",
        youDo: ["Elegir si el presentador serás tú (foto/grabación propia) o un avatar generado.", "Revisar que el uso de la imagen y la voz cumpla las políticas de TikTok."] },
      { id: "voz", label: "Voz y narración (TTS)", desc: "Convierte el guion en voz con IA (o graba la tuya).", queries: ["text to speech", "tts voice cloning"], keywords: ["tts", "speech", "voice", "audio", "voz"],
        howTo: "Convierte el guion en una voz en off natural (15–30 s) que narra el hook, el beneficio y el CTA; genera el audio que alimenta al avatar y al montaje.",
        youDo: ["Instalar el modelo TTS o usar su versión cloud (algunos piden GPU).", "Elegir la voz y generar una muestra para aprobarla."] },
      { id: "montaje", label: "Montaje del anuncio (producto → vídeo)", desc: "Guion, cortes, subtítulos, música y CTA en 9:16.", queries: ["ai product video", "short video generator"], keywords: ["product", "promo", "video", "generator", "shorts", "marketing", "editing", "captions", "agent", "skill"],
        howTo: "Es el director del anuncio: redacta 3 hooks de 2 segundos y un guion de 15–30 s, decide los planos (tus fotos/clips + b-roll IA + avatar), corta cada 1–2 s, añade subtítulos dinámicos, música y CTA final, y exporta en 9:16. El resultado debe ser contenido original.",
        youDo: ["Definir la oferta, el público y el tono (urgente, divertido, testimonial, unboxing…).", "Revisar y aprobar el vídeo final antes de publicar."] },
      { id: "publicar", label: "Publicación en TikTok", desc: "Sube o programa el vídeo en tu cuenta de TikTok.", queries: ["tiktok uploader", "social media scheduler"], keywords: ["tiktok", "upload", "uploader", "social", "scheduler", "publish", "post", "automation"],
        howTo: "Sube el vídeo a TikTok (o lo programa en tu cuenta) con título, hashtags, portada y audio; el mismo montaje sirve para Reels y Shorts.",
        youDo: ["Iniciar sesión en TikTok y obtener las cookies/sesión o credenciales de la API.", "Configurar la cuenta y la privacidad del vídeo; usar cuenta de empresa si usas la Biblioteca Comercial de música."] },
    ],
  },
  {
    id: "cartas",
    title: "Juego Android de cartas",
    icon: "🃏",
    summary: "Stack especializado para un juego de cartas en Android: motor de juego, backend de juego (colección, ranking y PvP), arte anime con IA, SFX, analítica/errores y compras integradas.",
    agentProfile: "Desarrollador senior de juegos de cartas móviles Android: Kotlin y/o Godot/LibGDX, sistema de turnos y reglas de cartas, animaciones, colección y mazos, guardado y economía, rendimiento en móviles de gama media (60 fps, memoria y tamaño del AAB), pruebas en emulador y dispositivo real, y cumplimiento de las políticas de Google Play. Usa el motor y los repos del stack en lugar de reinventar piezas.",
    match: ["cartas", "tcg", "ccg", "coleccionable", "coleccionables", "deckbuild", "deck-building", "mazos", "sobres"],
    youNeed: [
      "Android Studio (o el motor de juego) instalado y un móvil o emulador para probar a 60 fps.",
      "Un proyecto/instancia del backend de juego (Docker local o cloud) y sus claves.",
      "Cuenta de Google Play Console (25 $ único) cuando vayas a publicar o cobrar compras integradas.",
      "Decidir el modelo de negocio (gratis con anuncios, compras integradas o pago único) y revisar las licencias del arte generado.",
    ],
    buildSteps: [
      "Define las reglas del juego de cartas y el modelo de datos: carta (ataque, defensa, rareza, arte), mazo, jugador, colección, monedas y ranking.",
      "Crea el proyecto en el motor {{cartas:motor}} y exporta una prueba vacía a Android para verificar el pipeline (APK/AAB que instala y abre).",
      "Prepara el backend {{cartas:backend}}: usuarios, almacenamiento de cartas/mazos/colección, economía y clasificaciones (y salas si hay PvP).",
      "Genera los assets: arte de las cartas con {{cartas:arte}} (tamaño de carta consistente, p. ej. 512×768) y música/SFX con {{cartas:audio}}.",
      "Implementa la lógica de juego y las pantallas de colección, mazos y partida en el motor, conectadas al backend con estado guardado.",
      "Conecta analítica y reporte de errores con {{cartas:analitica}} y define los eventos clave (tutorial, primera partida, apertura de sobre, retención).",
      "Añade compras integradas con {{cartas:negocio}}, pruébalas con cuentas de prueba, firma el AAB y publica en Google Play.",
    ],
    roles: [
      { id: "motor", label: "Motor de juego (Godot / LibGDX)", desc: "Escenas, turnos, animación de cartas y exportación a Android.", queries: ["godot engine", "libgdx"], keywords: ["game", "engine", "godot", "libgdx", "2d", "android", "kotlin", "framework"],
        howTo: "Es el motor con el que se construye el juego: escenas, turnos, animación de cartas, pantallas de colección/mazos y exportación a Android. Godot (GDScript/C#) o LibGDX (Kotlin/Java) aportan render 2D, entrada táctil, animaciones y plantilla Android lista.",
        youDo: ["Instalar el motor y crear un proyecto vacío que exporte a Android.", "Decidir si el juego completo va en el motor o solo la pantalla de partida."] },
      { id: "backend", label: "Backend de juego (colección, ranking, PvP)", desc: "Usuarios, cartas, mazos, economía y multijugador en tiempo real.", queries: ["game backend server", "open source game backend"], keywords: ["game", "backend", "server", "multiplayer", "realtime", "leaderboard", "matchmaking", "nakama", "storage"],
        howTo: "Guarda cuentas, colección de cartas, mazos, monedas y ranking; si hay PvP, gestiona matchmaking y salas en tiempo real. Es el backend especializado en juegos (Nakama es el más conocido; Colyseus sirve para multijugador).",
        youDo: ["Desplegar el servidor con Docker (o su cloud) y copiar host y server key.", "Definir el almacenamiento (cards, decks, collection) y las clasificaciones."] },
      { id: "arte", label: "Arte de cartas con IA (anime)", desc: "Genera ilustraciones anime, fondos y marcos de carta.", queries: ["stable diffusion", "comfyui"], keywords: ["stable", "diffusion", "image", "generation", "ai", "comfyui", "comfy", "art"],
        howTo: "Genera el arte de las cartas (personajes anime, fondos, marcos) y recursos gráficos; exporta PNG al tamaño de carta (p. ej. 512×768) para el motor.",
        youDo: ["Instalarlo (idealmente con GPU) o usar una versión cloud.", "Elegir modelos/estilos y revisar los derechos de uso del arte generado."] },
      { id: "audio", label: "Efectos de sonido (SFX)", desc: "SFX para cartas, ataques, victoria y ambiente.", queries: ["game sound effects", "sfx generator"], keywords: ["sound effects", "sfx", "sfxr", "audio", "music", "synth", "wav", "sound generator"],
        howTo: "Crea la librería de efectos de sonido del juego (robar carta, ataque, victoria/derrota, interfaz) y pistas de ambiente; exporta en WAV/OGG que el motor reproduce.",
        youDo: ["Generar y recortar los SFX clave en WAV/OGG.", "Confirmar la licencia de la música y los efectos."] },
      { id: "negocio", label: "Compras integradas y publicación", desc: "Sobres, monedas, suscripciones y subida a Google Play.", queries: ["in-app purchase android language:Kotlin", "play billing language:Kotlin"], keywords: ["billing", "purchase", "in-app", "android", "play", "subscription", "store", "iap"],
        howTo: "Cobra compras integradas (sobres, monedas, pases) en Google Play y valida los recibos en el backend; el mismo canal sirve para publicar y actualizar el juego.",
        youDo: ["Crear la cuenta de Google Play Console (25 $) y dar de alta los productos integrados.", "Configurar la cuenta de servicio/claves de facturación y probar con cuentas de prueba."] },
      { id: "analitica", label: "Analítica y errores", desc: "Eventos del juego, retención y reporte de fallos.", queries: ["product analytics", "crash reporting android"], keywords: ["analytics", "events", "product", "crash", "reporting", "tracking", "mobile", "errors"],
        howTo: "Mide el embudo del juego (tutorial, primera partida, apertura de sobre, retención) y recoge crashes/errores de móviles reales para corregirlos.",
        youDo: ["Crear el proyecto/instancia y copiar la API key/DSN al juego.", "Definir los eventos y embudos clave."] },
    ],
  },
  {
    id: "juegos",
    title: "Juego móvil 2D",
    icon: "🎮",
    summary: "Stack especializado para un videojuego móvil 2D: motor de juego, backend de juego (progreso, récords y PvP), arte y sprites, SFX, analítica/errores y compras integradas.",
    agentProfile: "Desarrollador senior de videojuegos móviles Android: Kotlin y/o Godot/LibGDX, bucle de juego y máquina de estados, animación de sprites 2D, rendimiento a 60 fps en gama media (memoria y tamaño del AAB), pruebas en emulador y dispositivo real, y cumplimiento de las políticas de Google Play. Usa el motor y los repos del stack en lugar de reinventar piezas.",
    match: ["juego", "juegos", "videojuego", "arcade", "lucha", "street fighter", "pelea", "fighting", "plataformas", "platformer", "retro", "pixel art", "pixelart", "=2d", "roguelike", "shoot", "shmup", "rpg", "metroidvania", "=game", "gamedev"],
    kindHints: [
      {
        id: "lucha",
        match: ["lucha", "street fighter", "pelea", "fighting", "versus", "combate", "beat em up", "kof", "mortal kombat"],
        title: "Juego Android de lucha 2D",
        summary: "Stack especializado para un juego de lucha 2D en Android: motor de combate, backend de juego (luchadores, récords y PvP), arte y sprites, SFX de combate, analítica/errores y compras integradas.",
        roleTexts: {
          motor: { desc: "Bucle de combate, estados, hitboxes, sprites y controles táctiles.", howTo: "Es el motor del juego de lucha: bucle de combate, máquina de estados del luchador (idle, andar, ataque, bloqueo, especial, KO), hitboxes/hurtboxes, animaciones de sprites, controles táctiles (joystick + botones) y exportación a Android. Godot o LibGDX te dan render 2D, animación y entrada táctil." },
          backend: { howTo: "Guarda perfiles, luchadores desbloqueados, monedas, récords y ranking; si hay versus online, gestiona emparejamiento y salas (Nakama lo trae hecho; Colyseus sirve para salas propias)." },
          arte: { desc: "Sprites de luchadores, escenarios y efectos en estilo retro.", howTo: "Genera y edita los sprites del juego de lucha (luchadores, escenarios, retratos y efectos de golpe), en estilo retro/pixel si lo pides, y expórtalos como PNG o spritesheets por fotogramas de animación." },
          audio: { desc: "SFX de golpes, combos, KO y música de combate.", howTo: "Crea la librería de SFX del combate (golpe, bloqueo, combo, especial, KO, selección de personaje) y música de fondo; exporta en WAV/OGG que el motor reproduce." },
          negocio: { howTo: "Cobra compras integradas (luchadores, trajes, monedas, pases) en Google Play y valida los recibos en el backend; el mismo canal sirve para publicar y actualizar el juego." },
          analitica: { howTo: "Mide el embudo del juego (tutorial, primera pelea, personaje elegido, retención, victorias/derrotas) y recoge crashes/errores reales para ajustar dificultad y rendimiento." },
        },
        stepOverrides: {
          0: "Define el diseño del juego de lucha y el modelo de datos: luchadores (estadísticas, movimientos, animaciones), escenarios, jugador, progreso, monedas y récords.",
          4: "Implementa la lógica de combate (estados, hitboxes, daño, rondas, IA del rival si es 1 jugador), menús (selección de personaje, modo arcade/versus) y conexión con el backend con guardado.",
        },
      },
    ],
    youNeed: [
      "Android Studio (o el motor de juego) instalado y un móvil o emulador para probar a 60 fps.",
      "Un proyecto/instancia del backend de juego (Docker local o cloud) y sus claves.",
      "Cuenta de Google Play Console (25 $ único) cuando vayas a publicar o cobrar compras integradas.",
      "Decidir el modelo de negocio (gratis con anuncios, compras integradas o pago único) y revisar las licencias del arte y la música.",
    ],
    buildSteps: [
      "Define el diseño del juego (género, personajes, escenarios, reglas) y el modelo de datos: jugador, progreso, personajes/objetos desbloqueados, monedas y récords.",
      "Crea el proyecto en el motor {{juegos:motor}} y exporta una prueba vacía a Android para verificar el pipeline (APK/AAB que instala y abre).",
      "Prepara el backend {{juegos:backend}}: usuarios, guardado de progreso, economía y clasificaciones (y salas si hay multijugador).",
      "Genera los assets: personajes, escenarios y animaciones con {{juegos:arte}} y música/SFX con {{juegos:audio}}.",
      "Implementa la lógica del juego (bucle principal, controles táctiles, estados, físicas/colisiones), los menús y la conexión con el backend con guardado.",
      "Conecta analítica y reporte de errores con {{juegos:analitica}} y define los eventos clave (tutorial, primera partida, retención).",
      "Añade compras integradas con {{juegos:negocio}}, pruébalas con cuentas de prueba, firma el AAB y publica en Google Play.",
    ],
    roles: [
      { id: "motor", label: "Motor de juego (Godot / LibGDX)", desc: "Escenas, bucle de juego, animaciones 2D y exportación a Android.", queries: ["godot engine", "libgdx"], keywords: ["game", "engine", "godot", "libgdx", "2d", "android", "kotlin", "framework"],
        howTo: "Es el motor con el que se construye el juego: escenas, bucle principal, físicas/colisiones, animaciones 2D, pantallas de menú y exportación a Android. Godot (GDScript/C#) o LibGDX (Kotlin/Java) aportan render 2D, entrada táctil y plantilla Android lista.",
        youDo: ["Instalar el motor y crear un proyecto vacío que exporte a Android.", "Decidir si el juego completo va en el motor o solo la pantalla de juego."] },
      { id: "backend", label: "Backend de juego (progreso, récords, PvP)", desc: "Usuarios, guardado, economía y multijugador en tiempo real.", queries: ["game backend server", "open source game backend"], keywords: ["game", "backend", "server", "multiplayer", "realtime", "leaderboard", "matchmaking", "nakama", "storage"],
        howTo: "Guarda perfiles, progreso, personajes/objetos desbloqueados, monedas, récords y ranking; si hay multijugador, gestiona matchmaking y salas en tiempo real. Es el backend especializado en juegos (Nakama es el más conocido; Colyseus sirve para salas propias).",
        youDo: ["Desplegar el servidor con Docker (o su cloud) y copiar host y server key.", "Definir el almacenamiento (progreso, personajes, récords) y las clasificaciones."] },
      { id: "arte", label: "Arte y sprites 2D", desc: "Personajes, escenarios, animaciones y recursos gráficos.", queries: ["stable diffusion", "comfyui"], keywords: ["stable", "diffusion", "image", "generation", "ai", "comfyui", "comfy", "art"],
        howTo: "Genera el arte del juego (personajes, escenarios, objetos y efectos) y recursos gráficos; exporta PNG o spritesheets al tamaño que uses en el motor.",
        youDo: ["Instalarlo (idealmente con GPU) o usar una versión cloud.", "Elegir modelos/estilos y revisar los derechos de uso del arte generado."] },
      { id: "audio", label: "Efectos de sonido (SFX)", desc: "SFX de acciones, interfaz, victoria y ambiente.", queries: ["game sound effects", "sfx generator"], keywords: ["sound effects", "sfx", "sfxr", "audio", "music", "synth", "wav", "sound generator"],
        howTo: "Crea la librería de efectos de sonido del juego (acciones, interfaz, victoria/derrota) y pistas de ambiente; exporta en WAV/OGG que el motor reproduce.",
        youDo: ["Generar y recortar los SFX clave en WAV/OGG.", "Confirmar la licencia de la música y los efectos."] },
      { id: "negocio", label: "Compras integradas y publicación", desc: "Personajes, monedas, suscripciones y subida a Google Play.", queries: ["in-app purchase android language:Kotlin", "play billing language:Kotlin"], keywords: ["billing", "purchase", "in-app", "android", "play", "subscription", "store", "iap"],
        howTo: "Cobra compras integradas (personajes, cosméticos, monedas, pases) en Google Play y valida los recibos en el backend; el mismo canal sirve para publicar y actualizar el juego.",
        youDo: ["Crear la cuenta de Google Play Console (25 $) y dar de alta los productos integrados.", "Configurar la cuenta de servicio/claves de facturación y probar con cuentas de prueba."] },
      { id: "analitica", label: "Analítica y errores", desc: "Eventos del juego, retención y reporte de fallos.", queries: ["product analytics", "crash reporting android"], keywords: ["analytics", "events", "product", "crash", "reporting", "tracking", "mobile", "errors"],
        howTo: "Mide el embudo del juego (tutorial, primera partida, retención) y recoge crashes/errores de móviles reales para corregirlos.",
        youDo: ["Crear el proyecto/instancia y copiar la API key/DSN al juego.", "Definir los eventos y embudos clave."] },
    ],
  },
  {
    id: "mobile",
    title: "App móvil Android",
    icon: "📱",
    summary: "Stack para lanzar una app móvil: UI Android, backend, autenticación, notificaciones, analítica e IA en el dispositivo.",
    agentProfile: "Desarrollador senior Android: Kotlin + Jetpack Compose, Gradle, arquitectura en capas, permisos y ciclo de vida, rendimiento y batería, pruebas y publicación en Google Play.",
    match: ["app movil", "aplicacion movil", "android", "=ios", "app android", "app ios", "movil"],
    youNeed: [
      "Android Studio (estable) con JDK 17+ y un emulador o móvil con depuración USB.",
      "Cuenta y proyecto en el servicio backend elegido (o Docker para self-hosted): URL y clave pública/anon.",
      "Un proyecto de Firebase (`google-services.json`) si vas a usar notificaciones push.",
      "Google Play Console (25 $ único) solo cuando vayas a publicar.",
    ],
    buildSteps: [
      "Crea el proyecto Android en Android Studio (Kotlin + Jetpack Compose) y define las pantallas y el modelo de datos (p. ej. para cartas: carta, mazo, usuario, colección).",
      "Prepara el backend con {{mobile:backend}}: crea las tablas/colecciones (cartas, mazos, colección) y activa Realtime si quieres sincronización en vivo.",
      "Añade registro/login con {{mobile:auth}} y asocia cada dato al usuario.",
      "Integra la interfaz con {{mobile:ui}} para listas, fichas y detalle (p. ej. catálogo y detalle de carta).",
      "Activa {{mobile:push}} para avisos y {{mobile:analitica}} para eventos clave (apertura de sobres, partidas…).",
      "Opcional: suma {{mobile:onai}} para crear/clasificar cartas o generar textos sin conexión.",
      "Prueba en emulador y móvil real, firma el AAB/APK y publícalo en Google Play.",
    ],
    roles: [
      { id: "ui", label: "UI y componentes Android", desc: "Librerías y plantillas de interfaz.", queries: ["jetpack compose ui language:Kotlin", "android compose components language:Kotlin"], keywords: ["jetpack", "compose", "android", "kotlin", "components", "widget", "material", "layout"],
        howTo: "Es la capa visual: úsala para construir las pantallas de tu app (lista de cartas, detalle con imagen, mazos, ajustes) con Jetpack Compose en Kotlin. El repo aporta componentes, ejemplos y utilidades de UI que ahorran trabajo.",
        youDo: ["Añadir la dependencia Gradle que indique su README y sincronizar el proyecto.", "Adaptar los componentes a tu diseño (colores, tipografía, imágenes de las cartas)."] },
      { id: "backend", label: "Backend como servicio", desc: "Base de datos, API y tiempo real sin montar servidores.", queries: ["firebase alternative", "backend as a service"], keywords: ["backend", "baas", "database", "api", "server", "firebase", "supabase", "postgres", "realtime", "self-hosted"],
        howTo: "Es el «Firebase» de tu app: base de datos, API y sincronización en tiempo real. Para cartas anime crea tablas/colecciones como `cards` (catálogo), `users`, `decks` y `collection`; la app Android se conecta con su SDK/API.",
        youDo: ["Crear el proyecto (cloud o Docker) y copiar URL y clave pública a la configuración de la app.", "Crear las tablas y reglas de seguridad (cada usuario solo edita su colección)."] },
      { id: "auth", label: "Autenticación", desc: "Login, OAuth y gestión de usuarios.", queries: ["open source authentication", "auth library"], keywords: ["auth", "authentication", "login", "oauth", "sso", "users"],
        howTo: "Gestiona registro, inicio de sesión y sesión persistente (email, Google o anónimo) para que la colección y los mazos queden guardados en la nube de cada jugador.",
        youDo: ["Activar los proveedores de login en el backend elegido.", "Configurar la huella SHA-1/SHA-256 de la app si usas Google Sign-In."] },
      { id: "push", label: "Notificaciones push", desc: "Envío de notificaciones a móviles.", queries: ["push notification server", "push notifications"], keywords: ["push", "notification", "notifications", "fcm", "apns", "server"],
        howTo: "Envía notificaciones al móvil (nueva expansión, sobre disponible, recordatorio de partida) desde tu backend usando FCM/APNs.",
        youDo: ["Crear el proyecto Firebase y descargar `google-services.json` en el módulo `app`.", "Guardar la clave de servidor en el backend y programar el primer envío."] },
      { id: "analitica", label: "Analítica de producto", desc: "Eventos, embudos y retención.", queries: ["product analytics", "mobile analytics"], keywords: ["analytics", "product", "events", "mobile", "app", "tracking", "funnels", "insights"],
        howTo: "Mide eventos de producto (registro, apertura de sobres, mazos creados, retención) para saber qué engancha a los jugadores.",
        youDo: ["Crear el proyecto/instancia y copiar la API key al SDK de la app.", "Definir los eventos y embudos que quieres medir."] },
      { id: "onai", label: "IA en el dispositivo", desc: "Modelos locales y funciones de IA offline.", queries: ["llm inference", "on-device llm"], keywords: ["llm", "inference", "local", "on-device", "android", "mobile", "engine", "cpp"],
        howTo: "Ejecuta modelos de IA en el propio dispositivo: generar descripciones o textos de cartas, clasificar imágenes o recomendar mazos sin depender de la nube.",
        youDo: ["Elegir un modelo pequeño (1-3 GB máx.) compatible con móvil y añadirlo a los assets.", "Probar el rendimiento en un móvil de gama media."] },
    ],
  },
  {
    id: "saas",
    title: "Aplicación web / SaaS",
    icon: "🌐",
    summary: "Base para una aplicación web o SaaS: interfaz, backend, autenticación, base de datos, pagos y email.",
    agentProfile: "Desarrollador full-stack SaaS: modelo de datos, API, autenticación y permisos, pagos con webhooks, despliegue y observabilidad.",

    match: ["saas", "aplicacion web", "app web", "pagina web", "plataforma web", "web app", "software como servicio", "startup", "panel web", "crm"],
    youNeed: [
      "Dominio y hosting (Vercel, Fly.io, VPS…) y/o Docker.",
      "Cuenta de pasarela de pagos (Stripe…) y de envío de email (Resend, SMTP…) con sus claves.",
      "Definir planes, precios y qué datos guardas de cada usuario (RGPD).",
    ],
    buildSteps: [
      "Crea el proyecto y la interfaz con {{saas:ui}}.",
      "Monta la base de datos con {{saas:datos}} y la API con {{saas:backend}}.",
      "Añade login y permisos con {{saas:auth}}.",
      "Conecta cobros y suscripciones con {{saas:pagos}}.",
      "Configura los emails con {{saas:email}} y despliega.",
    ],
    roles: [
      { id: "ui", label: "Interfaz y componentes", desc: "Librería de componentes y diseño.", queries: ["ui component library", "react component library"], keywords: ["ui", "components", "library", "react", "design", "frontend"],
        howTo: "Librería de componentes y sistema de diseño para construir el panel y las pantallas del SaaS rápido y con un estilo coherente.",
        youDo: ["Añadir la librería al proyecto frontend y configurar el tema.", "Elegir los componentes base (tablas, formularios, modales)."] },
      { id: "backend", label: "Backend y API", desc: "Framework y servidor de aplicaciones.", queries: ["open source backend framework", "node backend framework"], keywords: ["backend", "api", "server", "framework", "web"],
        howTo: "Framework del servidor/API: rutas, validación, lógica de negocio y acceso a datos.",
        youDo: ["Crear el proyecto backend y definir los endpoints principales.", "Configurar variables de entorno y la conexión a la base de datos."] },
      { id: "auth", label: "Autenticación y usuarios", desc: "Login, sesiones y permisos.", queries: ["authentication library", "open source auth"], keywords: ["auth", "authentication", "login", "oauth", "user", "security"],
        howTo: "Registro, inicio de sesión, sesiones y roles; protege el panel y la API.",
        youDo: ["Configurar proveedores de login y recuperación de contraseña.", "Definir roles y permisos."] },
      { id: "datos", label: "Base de datos", desc: "Almacenamiento relacional o documental.", queries: ["open source database", "database management"], keywords: ["database", "sql", "postgres", "storage", "data"],
        howTo: "Motor de base de datos donde vivirá toda la información (usuarios, planes, registros).",
        youDo: ["Provisionarla (local con Docker o gestionada) y guardar la cadena de conexión.", "Diseñar el esquema inicial y las copias de seguridad."] },
      { id: "pagos", label: "Pagos y suscripciones", desc: "Cobros, planes y facturación.", queries: ["payment integration", "subscription billing"], keywords: ["payment", "billing", "subscription", "stripe", "checkout"],
        howTo: "Cobra suscripciones o pagos únicos y gestiona altas/bajas de planes con webhooks.",
        youDo: ["Crear los productos/planes en la pasarela y copiar las claves.", "Configurar el portal de cliente y los webhooks."] },
      { id: "email", label: "Email transaccional", desc: "Envío de correos y newsletters.", queries: ["email sending", "open source email marketing"], keywords: ["email", "smtp", "newsletter", "mail", "transactional"],
        howTo: "Envía emails transaccionales (bienvenida, facturas, avisos) y campañas desde tu propio dominio.",
        youDo: ["Verificar tu dominio (SPF/DKIM) y generar la API key o SMTP.", "Crear las plantillas de email."] },
    ],
  },
  {
    id: "educacion",
    title: "Academia online",
    icon: "🎓",
    summary: "Stack para vender y gestionar cursos: LMS, vídeo, evaluaciones, comunidad y pagos.",
    agentProfile: "Desarrollador de plataformas de formación: gestión de cursos y matrículas, streaming de vídeo con acceso controlado, pagos y automatización de emails.",

    match: ["curso online", "cursos online", "plataforma educativa", "elearning", "e-learning", "=lms", "academia online", "formacion online"],
    youNeed: [
      "Hosting/VPS o Docker para la plataforma y almacenamiento de vídeos (S3, Bunny, Mux…).",
      "Pasarela de pagos para cobrar cursos o suscripciones.",
      "Contenido inicial: lecciones, vídeos y textos.",
    ],
    buildSteps: [
      "Planifica cursos y lecciones y monta el LMS con {{educacion:lms}}.",
      "Conecta el vídeo con {{educacion:video}} para alojar y reproducir las clases.",
      "Añade tests y certificados con {{educacion:evaluacion}}.",
      "Abre la comunidad con {{educacion:comunidad}}.",
      "Cobra con {{educacion:pagos}} y automatiza los emails con {{educacion:email}}.",
    ],
    roles: [
      { id: "lms", label: "Plataforma de cursos (LMS)", desc: "Cursos, lecciones, alumnos y progreso.", queries: ["learning management system", "lms open source"], keywords: ["lms", "learning", "course", "courses", "education", "students"],
        howTo: "El núcleo: estructura de cursos, lecciones, matrículas, progreso y alumnos.",
        youDo: ["Instalar/desplegar el LMS y crear el primer curso.", "Personalizar la marca y los roles (alumno, profesor)."] },
      { id: "video", label: "Vídeo y streaming de clases", desc: "Reproducción y clases en directo.", queries: ["video streaming platform", "video course platform"], keywords: ["video", "streaming", "course", "player", "live"],
        howTo: "Aloja y reproduce las clases grabadas o en directo con control de acceso.",
        youDo: ["Configurar el almacenamiento/CDN de vídeo y subir una lección.", "Definir quién puede ver cada vídeo."] },
      { id: "evaluacion", label: "Cuestionarios y evaluaciones", desc: "Tests, exámenes y certificados.", queries: ["quiz platform open source", "online assessment"], keywords: ["quiz", "exam", "assessment", "test", "certificate"],
        howTo: "Crea cuestionarios, exámenes y certificados al completar módulos.",
        youDo: ["Diseñar el primer test y su nota de corte.", "Configurar la plantilla de certificado."] },
      { id: "comunidad", label: "Foro y comunidad", desc: "Discusión y soporte entre alumnos.", queries: ["community forum open source", "discourse alternative"], keywords: ["forum", "community", "discussion", "chat", "members"],
        howTo: "Foro o chat para resolver dudas entre alumnos y crear comunidad.",
        youDo: ["Elegir categorías y moderación.", "Sincronizar el login con la plataforma."] },
      { id: "pagos", label: "Pagos y suscripciones", desc: "Cobro de matrículas y planes.", queries: ["subscription billing", "payment integration"], keywords: ["payment", "billing", "subscription", "checkout", "stripe"],
        howTo: "Cobra matrículas, suscripciones o pagos fraccionados y da de alta la matrícula con webhooks.",
        youDo: ["Crear productos y precios en la pasarela.", "Conectar el pago con el alta de matrícula."] },
      { id: "email", label: "Email y automatización", desc: "Secuencias de bienvenida y avisos.", queries: ["open source email marketing", "email automation"], keywords: ["email", "newsletter", "automation", "campaigns", "mail"],
        howTo: "Secuencias de bienvenida, avisos de nuevo módulo y recordatorios para los alumnos.",
        youDo: ["Verificar el dominio y configurar SMTP/API.", "Escribir las plantillas clave."] },
    ],
  },
  {
    id: "restaurante",
    title: "Restaurante / hostelería",
    icon: "🍽️",
    summary: "Stack para un negocio de hostelería: TPV, pedidos online, reservas, inventario y fidelización.",
    agentProfile: "Integrador técnico de hostelería: flujos de sala y TPV, carta digital, pedidos y reservas; prioriza fiabilidad y facilidad de uso en tableta.",

    match: ["restaurante", "hosteleria", "cafeteria", "pizzeria", "pedidos online", "=tpv", "bar de tapas", "comida a domicilio"],
    youNeed: [
      "Un TPV o tableta, impresora de comandas y porfolio: define primero el flujo de sala.",
      "Dominio y hosting (o Docker) para pedidos online y reservas.",
      "Cuenta de pago online y datos fiscales para facturación.",
    ],
    buildSteps: [
      "Instala el TPV {{restaurante:tpv}} y carga carta, mesas y precios.",
      "Publica la carta online y pedidos con {{restaurante:pedidos}}.",
      "Activa reservas con {{restaurante:reservas}}.",
      "Controla stock y compras con {{restaurante:inventario}}.",
      "Fideliza con {{restaurante:fidelizacion}} y revisa ventas con {{restaurante:analitica}}.",
    ],
    roles: [
      { id: "tpv", label: "TPV y punto de venta", desc: "Caja, mesas, comandas y cobros.", queries: ["open source pos restaurant", "point of sale restaurant"], keywords: ["pos", "point", "sale", "restaurant", "cash", "orders"],
        howTo: "Caja, mesas, comandas y cobro: el sistema que se usa en el local.",
        youDo: ["Configurar carta, mesas e impuestos.", "Probar una comanda completa."] },
      { id: "pedidos", label: "Pedidos online y delivery", desc: "Menú digital, pedidos y reparto.", queries: ["online ordering restaurant", "food delivery platform"], keywords: ["ordering", "delivery", "food", "menu", "restaurant", "order"],
        howTo: "Menú digital y pedidos online/delivery conectados con el TPV.",
        youDo: ["Crear la carta online y las zonas de entrega.", "Conectar la pasarela de pago."] },
      { id: "reservas", label: "Reservas", desc: "Disponibilidad, mesas y citas.", queries: ["restaurant reservation system", "booking system open source"], keywords: ["reservation", "booking", "table", "appointment", "schedule"],
        howTo: "Gestiona disponibilidad, mesas y citas desde la web y el móvil.",
        youDo: ["Definir horarios, turnos y capacidad.", "Añadir el widget de reservas a tu web."] },
      { id: "inventario", label: "Inventario y compras", desc: "Stock, escandallos y proveedores.", queries: ["restaurant inventory", "inventory management"], keywords: ["inventory", "stock", "supplier", "products", "warehouse"],
        howTo: "Controla stock, proveedores y escandallos para reducir mermas.",
        youDo: ["Dar de alta ingredientes y proveedores.", "Registrar las primeras compras."] },
      { id: "fidelizacion", label: "Fidelización y marketing", desc: "Clientes, promociones y tarjetas de fidelidad.", queries: ["loyalty program open source", "restaurant crm"], keywords: ["loyalty", "crm", "customer", "marketing", "promotion"],
        howTo: "CRM y promociones para clientes habituales.",
        youDo: ["Importar clientes y definir recompensas.", "Configurar las promociones."] },
      { id: "analitica", label: "Analítica y facturación", desc: "Ventas, informes y facturación.", queries: ["open source analytics dashboard", "invoicing software open source"], keywords: ["analytics", "invoicing", "reports", "billing", "dashboard", "sales"],
        howTo: "Panel de ventas, productos estrella y facturación.",
        youDo: ["Conectar las ventas del TPV o importar datos.", "Elegir los informes semanales."] },
    ],
  },
];

const STOPWORDS = new Set([
  "para", "como", "con", "sin", "una", "uno", "unos", "unas", "los", "las", "del", "que", "por", "mi", "mis",
  "necesito", "quiero", "crear", "montar", "hacer", "construir", "propio", "propia", "propios", "propias",
  "aplicacion", "app", "web", "proyecto", "herramienta", "herramientas", "desde", "cero", "sobre", "esto",
  "esta", "este", "estos", "estas", "tengo", "ser", "estar", "mas", "pero", "donde", "cuando", "cual", "quien",
  "the", "and", "for", "with", "from", "that", "this", "into", "build", "want", "need", "create", "make", "my",
]);

export function normalizeText(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function matchScore(domain, normText) {
  const padded = ` ${normText} `;
  const hits = [];
  for (const raw of domain.match) {
    if (raw.startsWith("=")) {
      const word = raw.slice(1);
      const re = new RegExp(`(^|[^a-z0-9])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`);
      if (re.test(normText)) hits.push({ raw, score: 1, literal: word });
    } else if (padded.includes(raw)) {
      hits.push({ raw, score: raw.length >= 8 ? 3 : 2, literal: raw });
    }
  }
  // si una coincidencia contiene a otra ("agent" dentro de "agente", "tienda" dentro de "tienda online"), cuenta solo la más larga
  const filtered = hits.filter((h) => !hits.some((o) => o !== h && o.raw.length > h.raw.length && o.literal.includes(h.literal)));
  return filtered.reduce((sum, h) => sum + h.score, 0);
}

function genericRoles(normText) {
  const words = normText.split(/[^a-z0-9+#.]+/).filter((w) => w.length >= 3 && !STOPWORDS.has(w));
  const unique = [...new Set(words)].slice(0, 4);
  const q = unique.join(" ") || normText || "open source";
  const topic = unique.length ? `«${unique.join(" ")}»` : "tu proyecto";
  const mk = (id, label, desc, queries, keywords, howTo, youDo) => ({
    id, label, desc, queries, keywords, howTo, youDo,
  });
  return [
    mk("core", "Núcleo del proyecto", "Librería o herramienta que resuelve el corazón de la necesidad.", [q], unique,
      `Es la base de ${topic}: la herramienta o librería que resuelve la parte central de lo que quieres construir. Úsala como dependencia principal y sigue su README para el arranque.`,
      ["Leer su README, licencia y requisitos; comprobar que sigue mantenida.", "Instalarla y ejecutar su ejemplo mínimo antes de construir encima."]),
    mk("ui", "Interfaz y experiencia", "Capa visual, componentes y flujos de usuario.", [`${q} ui`], [...unique, "ui", "frontend", "components"],
      `Capa de presentación de ${topic}: pantallas, componentes y flujos de usuario; si el proyecto no tiene interfaz propia, úsala como inspiración o sáltala y anótalo.`,
      ["Elegir el framework/librería de interfaz y montar la primera pantalla.", "Conectar la interfaz con el núcleo y el API."]),
    mk("api", "Datos y API", "Persistencia, backend e integraciones.", [`${q} api`], [...unique, "api", "backend", "database"],
      `Persistencia e integraciones de ${topic}: almacenar los datos del proyecto y exponerlos al núcleo y a la interfaz mediante API.`,
      ["Definir el modelo de datos mínimo y levantarlo (Docker o servicio gestionado).", "Crear los endpoints o conectores que consumirán las demás piezas."]),
    mk("auto", "Automatización e IA", "Automatiza tareas repetitivas o añade IA.", [`${q} automation ai`], [...unique, "automation", "ai", "workflow"],
      `Automatización de ${topic}: flujos repetitivos, tareas programadas o funciones de IA que ahorran trabajo manual.`,
      ["Detectar qué tarea conviene automatizar primero.", "Desplegar la herramienta y conectar sus credenciales por `.env`."]),
    mk("gestion", "Gestión y analítica", "Paneles, informes y operación.", [`${q} dashboard`], [...unique, "dashboard", "analytics", "management"],
      `Paneles e informes de ${topic}: medir uso, resultados y operación para tomar decisiones y detectar problemas.`,
      ["Definir las 3-5 métricas clave del proyecto.", "Instalar el panel y conectar los datos del núcleo/API."]),
  ];
}

function genericPlan(normText) {
  const words = normText.split(/[^a-z0-9+#.]+/).filter((w) => w.length >= 3 && !STOPWORDS.has(w));
  const unique = [...new Set(words)].slice(0, 4);
  const topic = unique.length ? unique.join(", ") : "esta necesidad";
  const roles = genericRoles(normText).map((r) => ({ ...r, source: "generic", sourceTitle: "" }));
  return {
    title: unique.length ? `Proyecto: ${unique.join(" · ")}` : "Proyecto personalizado",
    icon: "🧩",
    summary: "No hay una plantilla específica para esta necesidad: he generado búsquedas genéricas con tus palabras clave para cubrir las piezas habituales de un stack, con un agente director especializado en el dominio detectado.",
    domains: [],
    generic: true,
    agentProfile: `Agente director especializado en ${topic}: antes de programar, investiga cómo se construye este tipo de proyecto (estándares, arquitectura y repos líderes), elige el enfoque más habitual del sector y dirige la construcción usando los repos del stack como base y sus alternativas como plan B.`,
    youNeed: [
      "Instalar el entorno que pidan los repos elegidos (Node, Python, Docker…) y Git.",
      "Revisar la licencia y el mantenimiento (último commit) de cada repo antes de construir sobre él.",
      "Reunir las cuentas o claves que pida el stack y decidir las reglas del negocio/del proyecto.",
    ],
    buildSteps: [
      `Investiga el dominio (${topic}): cómo se construye normalmente, qué arquitectura y herramientas son estándar y qué repos líderes existen además de los elegidos.`,
      "Prepara el entorno y crea el esqueleto del proyecto (repositorio git, gestor de paquetes, `.env.example` y Docker si hace falta).",
      "Integra {{generic:core}} como pieza central y valida su ejemplo mínimo.",
      "Añade {{generic:api}} para los datos y {{generic:ui}} para la interfaz de usuario.",
      "Suma {{generic:auto}} y {{generic:gestion}} para automatización e informes.",
      "Prueba el conjunto de extremo a extremo, documenta en el README y prepara la entrega.",
    ],
    roles,
  };
}

function composeSteps(domainStepLists, roles) {
  // domainStepLists: [{ domain, steps: [plantillas...] }]
  const included = new Set(roles.map((r) => `${r.source}:${r.id}`));
  const steps = [];
  const referenced = new Set();
  const placeholderRe = /\{\{([^}]+)\}\}/g;
  for (const { steps: templates } of domainStepLists) {
    for (const tpl of templates || []) {
      const keys = [...tpl.matchAll(placeholderRe)].map((m) => m[1]);
      if (!keys.every((k) => included.has(k))) continue;
      keys.forEach((k) => referenced.add(k));
      steps.push(tpl);
    }
  }
  for (const r of roles) {
    const key = `${r.source}:${r.id}`;
    if (!referenced.has(key)) steps.push(`Integra {{${key}}} y conéctalo con el resto del flujo.`);
  }
  return steps;
}

function pickKind(domain, normText) {
  if (!domain.kindHints) return null;
  const padded = ` ${normText} `;
  return domain.kindHints.find((h) => h.match.some((kw) => padded.includes(kw))) || null;
}

export function buildSearchPlan(needText, maxRoles = 6) {
  const norm = normalizeText(needText);
  if (!norm) return null;
  const ranked = DOMAINS
    .map((d) => ({ domain: d, score: matchScore(d, norm) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  if (!ranked.length) return genericPlan(norm);

  // si el usuario pide un anuncio/vídeo promocional, ese es el dominio que manda aunque mencione tienda, IA, etc.
  const promoIdx = ranked.findIndex((x) => x.domain.id === "promo");
  if (promoIdx > 0 && ranked[promoIdx].score >= 2) {
    const [promo] = ranked.splice(promoIdx, 1);
    ranked.unshift(promo);
  }

  // dominio principal + hasta un secundario si la necesidad mezcla dos áreas
  const primary = ranked[0];
  let secondary = ranked[1] && ranked[1].score >= Math.max(2, primary.score * 0.6) ? ranked[1] : null;
  if (secondary) {
    const p = primary.domain.id, s = secondary.domain.id;
    // los dominios de juego ya cubren el móvil (y las cartas ya implican juego): no hace falta combinarlos
    if (p === "cartas" && (s === "juegos" || s === "mobile")) secondary = null;
    if (p === "juegos" && (s === "cartas" || s === "mobile")) secondary = null;
    // el dominio de promo ya incluye generación de vídeo, voz y montaje: no se combina con el estudio de Shorts
    if (p === "promo" && s === "shorts") secondary = null;
  }

  const roles = [];
  const seen = new Set();
  const pushRole = (role, domainId, domainTitle) => {
    if (roles.length >= maxRoles) return;
    const key = `${domainId}:${role.id}`;
    if (seen.has(key)) return;
    seen.add(key);
    roles.push({ ...role, source: domainId, sourceTitle: domainTitle });
  };
  if (secondary) {
    // reparto: 4 piezas del dominio principal + 2 del secundario; se completa con el resto si falta
    const primaryQuota = Math.max(1, maxRoles - Math.min(2, secondary.domain.roles.length));
    for (const role of primary.domain.roles.slice(0, primaryQuota)) pushRole(role, primary.domain.id, primary.domain.title);
    for (const role of secondary.domain.roles.slice(0, maxRoles - roles.length)) pushRole(role, secondary.domain.id, secondary.domain.title);
  }
  for (const role of primary.domain.roles) pushRole(role, primary.domain.id, primary.domain.title);
  if (secondary) {
    for (const role of secondary.domain.roles) pushRole(role, secondary.domain.id, secondary.domain.title);
  }

  const domainsUsed = [primary.domain, ...(secondary ? [secondary.domain] : [])];
  const finalRoles = roles.slice(0, maxRoles);
  const youNeed = [...new Set(domainsUsed.flatMap((d) => d.youNeed || []))];

  // variante de género del dominio principal (p. ej. juego de lucha 2D): adapta título, perfil y textos de sus roles
  const primaryKind = pickKind(primary.domain, norm);
  let finalRolesOut = finalRoles;
  let domainStepLists = domainsUsed.map((d) => ({ domain: d, steps: d.buildSteps || [] }));
  let title = [primary.domain.title, ...(secondary ? [secondary.domain.title] : [])].join(" + ");
  let summary = primary.domain.summary;
  let agentProfile = [...new Set(domainsUsed.map((d) => d.agentProfile).filter(Boolean))].join(" ");
  if (primaryKind) {
    if (primaryKind.title) title = primaryKind.title + (secondary ? ` + ${secondary.domain.title}` : "");
    if (primaryKind.summary) summary = primaryKind.summary;
    if (primaryKind.agentProfile) agentProfile = primaryKind.agentProfile;
    finalRolesOut = finalRoles.map((r) => {
      if (r.source !== primary.domain.id) return r;
      const ov = primaryKind.roleTexts?.[r.id];
      return ov ? { ...r, ...ov } : r;
    });
    if (primaryKind.stepOverrides) {
      domainStepLists = domainStepLists.map((entry, i) => (i === 0
        ? { ...entry, steps: entry.steps.map((tpl, idx) => primaryKind.stepOverrides[idx] ?? tpl) }
        : entry));
    }
  }
  const secondaryNote = secondary ? ` Combinado con piezas de ${secondary.domain.title}.` : "";

  return {
    title,
    icon: primary.domain.icon,
    summary: summary + secondaryNote,
    domains: domainsUsed.map((d) => ({ id: d.id, title: d.title, icon: d.icon })),
    generic: false,
    agentProfile,
    youNeed,
    buildSteps: composeSteps(domainStepLists, finalRolesOut),
    roles: finalRolesOut,
  };
}

export function exampleNeeds() {
  return [
    { label: "🎬 Estudio de Shorts de YouTube", text: "Quiero montar un estudio de Shorts de YouTube para crear y publicar vídeos automáticamente" },
    { label: "⚖️ Bufete de abogados", text: "Necesito crear mi propio bufete de abogados y digitalizar la gestión del despacho" },
    { label: "🛒 Tienda online", text: "Quiero montar una tienda online para vender productos" },
    { label: "🤖 Agente de IA", text: "Quiero crear un agente de IA con RAG para atención al cliente" },
    { label: "📈 Trading", text: "Necesito un sistema de trading con backtesting y bots" },
    { label: "🃏 Juego Android de cartas", text: "Quiero crear una aplicación Android de cartas anime" },
    { label: "🎯 Anuncio TikTok de producto", text: "Quiero un vídeo promocional para TikTok de mi producto" },
  ];
}
