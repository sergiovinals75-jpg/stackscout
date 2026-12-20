import fs from "node:fs";

const s = fs.readFileSync("analysis/index-SM_VHW6u.js", "utf8");
const marker = "Cs=JSON.parse('";
const start = s.indexOf(marker) + marker.length;
const end = s.indexOf("');", start);
const raw = s.slice(start, end);
console.log("raw len", raw.length);
let data;
try {
  data = JSON.parse(raw);
} catch (e) {
  console.log("parse1 failed:", e.message.slice(0, 200));
  // maybe escaped double quotes
  data = JSON.parse(raw.replace(/\\"/g, '"'));
}
console.log("entries", data.length);
console.log("first", data[0]);
console.log("last", data[data.length - 1]);
console.log("keys", Object.keys(data[0]));
const sorted = data.every((d, idx) => idx === 0 || d.rank >= data[idx - 1].rank);
console.log("sorted by rank", sorted);
for (const t of ["KL.map", "KL.filter", "KL.length", "KL.slice"]) {
  console.log(t, s.split(t).length - 1);
}
fs.writeFileSync("analysis/star-history-indexed-repos.json", JSON.stringify(data));
