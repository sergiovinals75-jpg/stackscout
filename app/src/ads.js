// Banners publicitarios de StackScout.
// Los huecos están en index.html como <aside class="ad-slot" data-ad-slot="top|bottom">.
// Cada campaña se pinta en su hueco; si un hueco no tiene campaña se queda vacío (oculto por CSS).
// Los banners son HTML estático nuestro (texto, sin imágenes ni scripts de terceros): no se hace
// ninguna petición al anunciante hasta que el visitante hace clic. Para cambiar de red
// (Carbon Ads, EthicalAds, AdSense…) basta con sustituir la campaña por su unidad.
import { track } from "./analytics.js";

const AMAZON_TAG = "diariodeunacu-21";
const AMAZON_DISCLOSURE = "Publicidad · Como Afiliado de Amazon, obtengo ingresos por las compras adscritas que cumplen los requisitos aplicables.";

export const CAMPAIGNS = [
  {
    id: "minipc-nipogi-ak1plus",
    slot: "top",
    network: "amazon",
    asin: "B099KMCT4X",
    title: "¿Quieres montar tu stack en casa?",
    text: "Mini PC NiPoGi AK1PLUS · Intel N5030 · 12 GB RAM · 256 GB SSD · Windows 11 Pro · doble HDMI 4K.",
    cta: "Ver en Amazon",
  },
  {
    id: "airpods-5",
    slot: "bottom",
    network: "amazon",
    asin: "B0HJB6SQS3",
    title: "Apple AirPods 5",
    text: "Cancelación activa de ruido, audio espacial personalizado, chip H2 y estuche de carga USB-C.",
    cta: "Ver en Amazon",
  },
];

function amazonUrl(asin) {
  return `https://www.amazon.es/dp/${encodeURIComponent(asin)}?tag=${encodeURIComponent(AMAZON_TAG)}`;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderCampaign(c) {
  const card = el("article", "ad-card");
  card.dataset.adId = c.id;

  card.append(el("span", "ad-tag", "Publicidad"));

  const body = el("div", "ad-body");
  body.append(el("strong", null, c.title), el("span", null, c.text));
  card.append(body);

  const link = el("a", "ad-cta", `${c.cta} ↗`);
  link.href = amazonUrl(c.asin);
  link.target = "_blank";
  link.rel = "sponsored noopener noreferrer";
  link.dataset.adCta = c.id;
  card.append(link);

  card.append(el("p", "ad-disclosure", AMAZON_DISCLOSURE));
  return card;
}

export function renderAds() {
  for (const slot of document.querySelectorAll(".ad-slot[data-ad-slot]")) {
    const campaigns = CAMPAIGNS.filter((c) => c.slot === slot.dataset.adSlot);
    slot.replaceChildren(...campaigns.map(renderCampaign));
  }
  document.addEventListener("click", (e) => {
    const link = e.target instanceof Element ? e.target.closest("[data-ad-cta]") : null;
    if (link) track("clic-anuncio", link.dataset.adCta);
  });
}

if (typeof document !== "undefined") renderAds();
