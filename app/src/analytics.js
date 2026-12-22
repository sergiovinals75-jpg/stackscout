// Analítica agregada y sin cookies con GoatCounter (https://www.goatcounter.com).
// El script se carga en index.html; si un bloqueador lo impide, estas funciones no hacen nada
// y la app sigue funcionando igual.

function gc() {
  return typeof window !== "undefined" ? window.goatcounter : null;
}

// Evento propio: se llama con camelCase y aparece en la sección «Events» del panel.
export function track(name, detail) {
  try {
    const g = gc();
    if (g && typeof g.count === "function") {
      const title = detail === undefined || detail === null ? name : String(detail);
      g.count({ path: name, title, event: true });
    }
  } catch {
    // la analítica nunca debe romper la app
  }
}

// Vista virtual para las rutas por hash (la app es una sola página: necesidad / comparativa).
export function pageview(path, title) {
  try {
    const g = gc();
    if (g && typeof g.count === "function") {
      g.count({ path, title: title || path });
    }
  } catch {
    // idem
  }
}
