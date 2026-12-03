// Draws docs/figures/accuracy.png from accuracy.json. Run: npm run eval
import { readFileSync, writeFileSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";

const dir = new URL("../../docs/figures/", import.meta.url);
const { rows } = JSON.parse(readFileSync(new URL("accuracy.json", dir), "utf8"));
const pick = (plan: string) => rows.filter((r: any) => r.plan === plan);
const near = pick("real_4m");
const far = pick("real_6m");

const INK = "#0b0b0b", INK2 = "#52514e", GRID = "#e4e3df", BLUE = "#2a78d6", ORANGE = "#eb6834";
const W = 1200, H = 560, PW = 440, PH = 300, TOP = 150;
const X = (n: number) => ((n - 0.15) / 1.45) * PW;
const t = (x: number, y: number, s: string, size = 16, fill = INK2, extra = "") =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${s}</text>`;

function panel(ox: number, title: string, sub: string, max: number, ticks: number[], fmt: (v: number) => string,
  series: { data: any[]; key: string; color: string; dash?: string; name: string }[]): string {
  const Y = (v: number) => PH - (v / max) * PH;
  let g = `<g transform="translate(${ox},${TOP})">` + t(0, -44, title, 20, INK, 'font-weight="600"') + t(0, -20, sub, 15);
  for (const v of ticks) {
    g += `<line x1="0" x2="${PW}" y1="${Y(v)}" y2="${Y(v)}" stroke="${GRID}"/>` + t(-10, Y(v) + 5, fmt(v), 14, INK2, 'text-anchor="end"');
  }
  for (const r of near) g += t(X(r.noiseDeg), PH + 24, String(r.noiseDeg), 14, INK2, 'text-anchor="middle"');
  g += t(PW / 2, PH + 50, "Real aim wobble (degrees)", 15, INK2, 'text-anchor="middle"');
  for (const s of series) {
    const pts = s.data.map((r) => `${X(r.noiseDeg)},${Y(r[s.key])}`);
    g += `<polyline points="${pts.join(" ")}" fill="none" stroke="${s.color}" stroke-width="2" ${s.dash ? `stroke-dasharray="${s.dash}"` : ""}/>`;
    for (const p of pts) { const [x, y] = p.split(","); g += `<circle cx="${x}" cy="${y}" r="5" fill="${s.color}" stroke="#fcfcfb" stroke-width="2"/>`; }
    const last = s.data[s.data.length - 1];
    g += t(X(last.noiseDeg) + 12, Y(last[s.key]) + 5, s.name, 14, INK);
  }
  return g + "</g>";
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="Helvetica, Arial, sans-serif">
<rect width="${W}" height="${H}" fill="#fcfcfb"/>
${t(80, 44, "How well shaky aim measures the wire", 26, INK, 'font-weight="600"')}
${t(80, 72, `Simulated, ${rows[0].trials.toLocaleString("en-US")} tries per point. Ordinary sag. The engine always assumes 0.75 degrees.`, 16)}
${panel(80, "Error at the lowest point of the wire", "Solid: typical (median). Dashed: worst 1 in 20 (p95).", 100, [0, 25, 50, 75, 100], (v) => `${v} cm`, [
    { data: far, key: "lowP95Cm", color: ORANGE, dash: "6 5", name: "6 m, p95" },
    { data: near, key: "lowP95Cm", color: BLUE, dash: "6 5", name: "4 m, p95" },
    { data: far, key: "lowMedianCm", color: ORANGE, name: "6 m" },
    { data: near, key: "lowMedianCm", color: BLUE, name: "4 m" },
  ])}
${panel(680, "How often the full 10 ft is really kept", "True wire within 2 sigma + 30 cm sag allowance of the fit.", 1, [0, 0.25, 0.5, 0.75, 1], (v) => `${Math.round(v * 100)}%`, [
    { data: far, key: "coverage2SigmaPlusSag", color: ORANGE, name: "" },
    { data: near, key: "coverage2SigmaPlusSag", color: BLUE, name: "" },
  ])}
<circle cx="86" cy="532" r="6" fill="${BLUE}"/>${t(100, 537, "Pole bases pinched from 4 m away", 15, INK)}
<circle cx="386" cy="532" r="6" fill="${ORANGE}"/>${t(400, 537, "Pole bases pinched from 6 m away", 15, INK)}
</svg>`;
writeFileSync(new URL("accuracy.png", dir), new Resvg(svg, { font: { loadSystemFonts: true } }).render().asPng());
console.log("wrote docs/figures/accuracy.png");
