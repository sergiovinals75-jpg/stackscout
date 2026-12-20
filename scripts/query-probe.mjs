// Sonda rápida de consultas de GitHub Search para ajustar el catálogo de dominios.
// Uso: node scripts/query-probe.mjs "query 1" "query 2" ...
const queries = process.argv.slice(2);
for (const q of queries) {
  const params = new URLSearchParams({ q, sort: "stars", order: "desc", per_page: "6" });
  const res = await fetch(`https://api.github.com/search/repositories?${params}`, {
    headers: { Accept: "application/vnd.github+json" },
  });
  if (!res.ok) {
    console.log(`\n[${q}] HTTP ${res.status}: ${(await res.text()).slice(0, 120)}`);
    continue;
  }
  const data = await res.json();
  console.log(`\n[${q}] total≈${data.total_count}`);
  for (const it of data.items || []) {
    console.log(`  ${it.full_name} ★${it.stargazers_count} · ${it.language || "?"} · ${it.license?.spdx_id || "sin lic."} · ${(it.description || "").slice(0, 75)}`);
  }
  await new Promise((r) => setTimeout(r, 300));
}
