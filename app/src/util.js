export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function formatCompact(n) {
  const num = Number(n) || 0;
  if (num >= 1e6) {
    const v = (num / 1e6).toFixed(1).replace(/\.0$/, "");
    return `${v}M`;
  }
  if (num >= 1e3) {
    const v = (num / 1e3).toFixed(1).replace(/\.0$/, "");
    return `${v}k`;
  }
  return String(Math.round(num));
}

export function formatNumber(n) {
  return new Intl.NumberFormat("es").format(Number(n) || 0);
}

export function timeAgo(iso) {
  const ms = Date.parse(iso || "");
  if (!Number.isFinite(ms)) return "";
  const days = Math.floor((Date.now() - ms) / 864e5);
  if (days <= 0) return "hoy";
  if (days === 1) return "ayer";
  if (days < 30) return `hace ${days} días`;
  if (days < 365) {
    const months = Math.round(days / 30);
    return `hace ${months} ${months === 1 ? "mes" : "meses"}`;
  }
  const years = Math.floor(days / 365);
  return `hace ${years} ${years === 1 ? "año" : "años"}`;
}

export function formatDate(iso) {
  const ms = Date.parse(iso || "");
  if (!Number.isFinite(ms)) return "";
  return new Date(ms).toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
