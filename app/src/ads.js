// Banners publicitarios de StackScout.
// Los huecos están en index.html como <aside class="ad-slot" data-ad-slot="top|bottom">.
// Cada campaña se pinta en su hueco; si un hueco no tiene campaña se queda vacío (oculto por CSS).
// La imagen del producto se carga del CDN de Amazon (m.media-amazon.com); no se carga ningún script
// del anunciante ni cookie hasta que el visitante hace clic. Para cambiar de red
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
    image: "https://m.media-amazon.com/images/I/61+AGxtqqIL._AC_SX144_.jpg",
    title: "¿Quieres montar tu stack en casa?",
    text: "Mini PC NiPoGi AK1PLUS · Intel N5030 · 12 GB RAM · 256 GB SSD · Windows 11 Pro · doble HDMI 4K.",
    cta: "Ver en Amazon",
  },
  {
    id: "airpods-5",
    slot: "bottom",
    network: "amazon",
    asin: "B0HJB6SQS3",
    image: "https://m.media-amazon.com/images/I/61EljWBP9+L._AC_SX144_.jpg",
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

// Enlace de afiliado (imagen y botón comparten el mismo destino y el mismo seguimiento de clic).
function affiliateLink(c, className, text) {
  const link = el("a", className, text);
  link.href = amazonUrl(c.asin);
  link.target = "_blank";
  link.rel = "sponsored noopener noreferrer";
  link.dataset.adCta = c.id;
  return link;
}

function renderCampaign(c) {
  const card = el("article", "ad-card");
  card.dataset.adId = c.id;

  const thumbLink = affiliateLink(c, "ad-thumb-link");
  const img = el("img", "ad-thumb");
  img.src = c.image;
  img.alt = "";
  img.width = 72;
  img.height = 72;
  img.loading = "lazy";
  img.decoding = "async";
  img.referrerPolicy = "no-referrer";
  thumbLink.append(img);
  card.append(thumbLink);

  const body = el("div", "ad-body");
  const titleLink = affiliateLink(c, "ad-title-link");
  titleLink.append(el("strong", null, c.title));
  body.append(el("span", "ad-tag", "Publicidad"), titleLink, el("span", null, c.text));
  card.append(body);

  card.append(affiliateLink(c, "ad-cta", `${c.cta} ↗`));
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
