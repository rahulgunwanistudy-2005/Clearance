// Draws the Devpost figures from the same Core files the Lens runs. Run: npx tsx eval/figures.ts
// Inputs are the five pinches of the film (devpost/film/path.json): the head positions and
// where it looked. Nothing here reads the stand-in wire except the dashed "true wire" line,
// drawn for comparison after the fit.
import { mkdirSync, writeFileSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";
import { humGain } from "../../Assets/Scripts/Core/audio";
import { stationWidths } from "../../Assets/Scripts/Core/bands";
import { evalCatenary } from "../../Assets/Scripts/Core/catenary";
import { classify, makeVerdict } from "../../Assets/Scripts/Core/clearance";
import { RULE_CM } from "../../Assets/Scripts/Core/constants";
import { ClearanceEngine } from "../../Assets/Scripts/Core/engine";
import { latOf, sOf } from "../../Assets/Scripts/Core/span";
import { flatWire, rayTo } from "../test/helpers";
import { v3 } from "../../Assets/Scripts/Core/vec";

const out = new URL("../../devpost/img/", import.meta.url);
mkdirSync(out, { recursive: true });

const INK = "#16181d", INK2 = "#5b6070", GRID = "#e6e7ea", BG = "#ffffff";
const RED = "#ff2921", AMBER = "#ffa814", GREEN = "#59ffb8", GREEN_INK = "#0e9f6e", WIRE = "#2b2f38";
const FONT = "Avenir Next, Helvetica, Arial, sans-serif";
const t = (x: number, y: number, s: string, size = 18, fill = INK2, extra = "") =>
  `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size}" fill="${fill}" ${extra}>${s}</text>`;
const m = (cm: number) => (cm / 100).toFixed(1);
const ft = (cm: number) => Math.round(cm / 30.48);
function save(name: string, w: number, h: number, body: string): void {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" font-family="${FONT}"><rect width="${w}" height="${h}" fill="${BG}"/>${body}</svg>`;
  writeFileSync(new URL(name, out), new Resvg(svg, { font: { loadSystemFonts: true } }).render().asPng());
  console.log("wrote devpost/img/" + name);
}

// ---- The film's measurement, run through the engine ----
const FLOOR = -172;
const EYE = -7;
const truth = { low: 690, a: 18000, half: 800, z: -600 };
const trueY = (x: number) => truth.low + truth.a * (Math.cosh(x / truth.a) - 1); // above the floor
const eng = new ClearanceEngine(FLOOR);
const pinches = [
  { from: [-520, EYE, -250], at: [-800, FLOOR, -600] },
  { from: [520, EYE, -250], at: [800, FLOOR, -600] },
  { from: [150, EYE, 350], at: [480, FLOOR + trueY(480), -600] },
  { from: [150, EYE, 350], at: [0, FLOOR + trueY(0), -600] },
  { from: [150, EYE, 350], at: [-480, FLOOR + trueY(480), -600] },
];
for (const p of pinches) {
  const ok = eng.pinch(rayTo(v3(p.from[0], p.from[1], p.from[2]), v3(p.at[0], p.at[1], p.at[2])));
  if (!ok) throw new Error("pinch refused: " + eng.frame.message);
}
const f = eng.frame;
const w = f.wire;
const R = f.sleeveR;
const fitY = (s: number) => evalCatenary(w.cat, s);
const S = w.frame.S;
let lowFit = Infinity;
for (let s = 0; s <= S; s += 5) lowFit = Math.min(lowFit, fitY(s));
console.log(`fit: span ${m(S)} m, lowest ${lowFit.toFixed(1)} cm (true ${truth.low}), sigma ${f.sigma.toFixed(1)} cm, sleeve R ${R.toFixed(1)} cm`);

// ---- 1. From five head rays to a wire ----
{
  const W = 1600, H = 900;
  let g = t(70, 70, "From five head rays to a wire with an error bar", 34, INK, 'font-weight="600"') +
    t(70, 108, "The film's five pinches, run through the engine the Lens runs. The engine never sees the wire.", 20);
  // Left: plan from above.
  const px = (x: number) => 110 + (x + 1000) * 0.3, pz = (z: number) => 220 + (z + 800) * 0.3;
  g += `<g>` + t(110, 190, "From above", 22, INK, 'font-weight="600"');
  g += `<line x1="${px(-800)}" y1="${pz(-600)}" x2="${px(800)}" y2="${pz(-600)}" stroke="${WIRE}" stroke-width="2" stroke-dasharray="7 6"/>`;
  for (const [i, p] of pinches.entries()) {
    const base = i < 2;
    // Draw each ray to where it met the floor (bases) or the poles' plane (sightings).
    const hit = base ? f.markers.bases[i] : f.markers.sights[i - 2];
    g += `<line x1="${px(p.from[0])}" y1="${pz(p.from[2])}" x2="${px(hit.x)}" y2="${pz(hit.z)}" stroke="${base ? INK2 : RED}" stroke-width="2"/>`;
    g += `<circle cx="${px(hit.x)}" cy="${pz(hit.z)}" r="7" fill="${base ? INK : RED}"/>`;
    g += `<circle cx="${px(p.from[0])}" cy="${pz(p.from[2])}" r="9" fill="#fff" stroke="${INK}" stroke-width="2.5"/>`;
  }
  g += t(px(-800) - 10, pz(-600) - 18, "pole A", 17, INK, 'text-anchor="middle"') + t(px(800) + 10, pz(-600) - 18, "pole B", 17, INK, 'text-anchor="middle"');
  g += t(px(150) + 16, pz(350) + 6, "head, 3 looks at the wire", 17, INK);
  g += t(px(-520) - 14, pz(-250) + 32, "head", 17, INK, 'text-anchor="middle"') + t(px(520) + 14, pz(-250) + 32, "head", 17, INK, 'text-anchor="middle"');
  g += `<line x1="${px(-800)}" y1="${pz(800)}" x2="${px(-500)}" y2="${pz(800)}" stroke="${INK2}" stroke-width="2"/>` + t(px(-500) + 10, pz(800) + 6, "3 m", 16);
  g += `</g>`;
  // Right: elevation along the span.
  const ex = (s: number) => 820 + (s / S) * 700, ey = (h: number) => 780 - h * 0.42;
  g += t(820, 200, "Along the span, looking at it from the side", 22, INK, 'font-weight="600"');
  g += `<line x1="${ex(0) - 30}" y1="${ey(0)}" x2="${ex(S) + 30}" y2="${ey(0)}" stroke="${INK}" stroke-width="2"/>` + t(ex(S) + 30, ey(0) + 26, "ground", 16, INK2, 'text-anchor="end"');
  for (const s of [0, S]) g += `<rect x="${ex(s) - 5}" y="${ey(880)}" width="10" height="${ey(0) - ey(880)}" fill="#8a7560"/>`;
  let top = "", bot = "", fit = "", tru = "";
  for (let s = 0; s <= S; s += S / 60) {
    top += `${ex(s)},${ey(fitY(s) + R)} `; bot = `${ex(s)},${ey(fitY(s) - R)} ` + bot;
    fit += `${ex(s)},${ey(fitY(s))} `; tru += `${ex(s)},${ey(trueY(s - S / 2))} `;
  }
  g += `<polygon points="${top}${bot}" fill="${RED}" fill-opacity="0.12" stroke="${RED}" stroke-opacity="0.5"/>`;
  g += `<polyline points="${tru}" fill="none" stroke="${INK2}" stroke-width="2" stroke-dasharray="7 6"/>`;
  g += `<polyline points="${fit}" fill="none" stroke="${RED}" stroke-width="3"/>`;
  for (let i = 0; i < 3; i++) {
    const p = f.markers.sights[i];
    const s = sOf(w.frame, p.x, p.z);
    g += `<circle cx="${ex(s)}" cy="${ey(p.y - FLOOR)}" r="7" fill="${RED}"/>`;
  }
  const lowS = w.cat.s0;
  g += `<line x1="${ex(lowS)}" y1="${ey(lowFit)}" x2="${ex(lowS)}" y2="${ey(lowFit - R)}" stroke="${RED}" stroke-width="2"/>`;
  g += t(ex(lowS) + 10, ey(lowFit - R / 2) + 6, `sleeve radius ${m(R)} m`, 17, INK);
  g += t(ex(lowS) + 10, ey(lowFit - R / 2) + 28, `= 10 ft + 2 x ${f.sigma.toFixed(0)} cm + 30 cm sag`, 16, INK2);
  g += t(ex(0), 236, `Red line: fitted wire, lowest ${m(lowFit)} m above the ground. Pink: the sleeve.`, 17, RED);
  g += t(ex(0), 260, `Dashed (under the red): the stand-in wire, lowest ${m(truth.low)} m.`, 17, INK2);
  g += t(70, 860, "Dots: where each pinch landed. Pole feet from the floor; wire sightings on the upright plane through the two poles. Sigma from 300 simulated re-aims at 0.75 degrees.", 17);
  save("fig-measure.png", W, H, g);
}

// ---- 2. Bands from above, the film's street ----
{
  const W = 1600, H = 1000;
  const x0 = -1000, x1 = 1000, z0 = -1700, z1 = 1000, k = 0.3, ox = 120, oz = 140;
  const X = (x: number) => ox + (x - x0) * k, Z = (z: number) => oz + (z - z0) * k;
  let g = t(70, 60, "Bands for an 8 m ladder, from above", 34, INK, 'font-weight="600"') +
    t(70, 96, "Computed by the engine from the film's five pinches. Each 10 cm square is where the ladder's foot would stand.", 20);
  const v = makeVerdict();
  const step = 10;
  let cells = "";
  for (let x = x0; x < x1; x += step) for (let z = z0; z < z1; z += step) {
    classify(v, w, 800, R, x + step / 2, z + step / 2);
    if (!v.measured) continue;
    const c = v.band === "RED" ? RED : v.band === "AMBER" ? AMBER : null;
    if (c) cells += `<rect x="${X(x).toFixed(1)}" y="${Z(z).toFixed(1)}" width="${(step * k + 0.6).toFixed(1)}" height="${(step * k + 0.6).toFixed(1)}" fill="${c}" fill-opacity="${v.band === "RED" ? 0.8 : 0.75}"/>`;
  }
  g += `<rect x="${X(-800)}" y="${Z(z0)}" width="${1600 * k}" height="${(z1 - z0) * k}" fill="${GREEN}" fill-opacity="0.28"/>` + cells;
  g += `<rect x="${X(x0)}" y="${Z(z0)}" width="${(x1 - x0) * k}" height="${(z1 - z0) * k}" fill="none" stroke="${GRID}" stroke-width="2"/>`;
  g += `<line x1="${X(-800)}" y1="${Z(-600)}" x2="${X(800)}" y2="${Z(-600)}" stroke="${WIRE}" stroke-width="3"/>`;
  for (const x of [-800, 800]) g += `<circle cx="${X(x)}" cy="${Z(-600)}" r="9" fill="#8a7560" stroke="#fff" stroke-width="2"/>`;
  g += t(X(800) + 16, Z(-600) + 6, "line", 18, INK);
  const stops: [number, string, string][] = [[-450, "Under the line: red", RED], [30, "Step back: amber", "#c27c00"], [900, "Further back: clear", GREEN_INK]];
  for (const [z, label, c] of stops) {
    g += `<circle cx="${X(150)}" cy="${Z(z)}" r="11" fill="#fff" stroke="${INK}" stroke-width="3"/>`;
    g += `<line x1="${X(150) + 14}" y1="${Z(z)}" x2="${X(x1) + 20}" y2="${Z(z)}" stroke="${INK2}" stroke-width="1.5" stroke-dasharray="4 4"/>` + t(X(x1) + 30, Z(z) + 7, label, 20, c, 'font-weight="600"');
  }
  const red = stationWidths({ red: 0, amber: 0 }, w, 800, R, w.cat.s0);
  const cx = X(x1) + 300;
  g += t(cx, 200, "At the lowest point of the line", 22, INK, 'font-weight="600"');
  g += t(cx, 236, `Red: ${m(red.red)} m (${ft(red.red)} ft) each side of the line.`, 20, RED);
  g += t(cx, 266, "Stand the ladder up here and it reaches the sleeve.", 18, INK2);
  g += t(cx, 306, `Amber: out to ${m(red.amber)} m (${ft(red.amber)} ft).`, 20, "#c27c00");
  g += t(cx, 336, "Standing is clear, but if it tipped it would reach.", 18, INK2);
  g += t(cx, 376, "Green: neither.", 20, GREEN_INK);
  g += t(cx, 440, "White rings: where the film stops.", 18, INK2);
  g += t(cx, 470, "Outside the two poles nothing is measured,", 18, INK2);
  g += t(cx, 496, "so no bands are drawn; the Lens says", 18, INK2);
  g += t(cx, 522, "\"Not measured here\".", 18, INK2);
  g += `<line x1="${X(x0)}" y1="${Z(z1) + 24}" x2="${X(x0 + 500)}" y2="${Z(z1) + 24}" stroke="${INK2}" stroke-width="2"/>` + t(X(x0 + 500) + 10, Z(z1) + 30, "5 m", 16);
  save("fig-bands-plan.png", W, H, g);
}

// ---- 3. Why red, why amber: a cross-section, three ladders ----
{
  const W = 1600, H = 1000;
  const lowS = w.cat.s0;
  const hw = fitY(lowS);
  let g = t(70, 60, "Why red, why amber: the same line, three ladders", 34, INK, 'font-weight="600"') +
    t(70, 96, `A slice square to the line at its lowest point (${m(hw)} m up), from the film's measurement. Sleeve radius ${m(R)} m.`, 20);
  const k = 0.165;
  const rows = [600, 800, 1000];
  rows.forEach((L, i) => {
    const ox = 290 + i * 510;
    const gy = 800;
    const X = (d: number) => ox + d * k;
    const Y = (h: number) => gy - h * k;
    const wd = stationWidths({ red: 0, amber: 0 }, w, L, R, lowS);
    g += t(ox, 200, `${m(L)} m (${ft(L)} ft) ladder`, 26, INK, 'font-weight="600" text-anchor="middle"');
    g += t(ox, 236, `Red to ${m(wd.red)} m (${ft(wd.red)} ft)`, 20, RED, 'text-anchor="middle"');
    g += t(ox, 264, `Amber to ${m(wd.amber)} m (${ft(wd.amber)} ft)`, 20, "#c27c00", 'text-anchor="middle"');
    g += `<rect x="${X(-1400)}" y="${gy}" width="${2800 * k}" height="12" fill="${GREEN}" fill-opacity="0.45"/>`;
    g += `<rect x="${X(-wd.amber)}" y="${gy}" width="${2 * wd.amber * k}" height="12" fill="${AMBER}"/>`;
    g += `<rect x="${X(-wd.red)}" y="${gy}" width="${2 * wd.red * k}" height="12" fill="${RED}"/>`;
    g += `<circle cx="${X(0)}" cy="${Y(hw)}" r="${R * k}" fill="${RED}" fill-opacity="0.1" stroke="${RED}" stroke-opacity="0.6" stroke-width="2"/>`;
    g += `<circle cx="${X(0)}" cy="${Y(hw)}" r="5" fill="${WIRE}"/>`;
    g += `<line x1="${X(wd.red)}" y1="${Y(0)}" x2="${X(wd.red)}" y2="${Y(L)}" stroke="${INK}" stroke-width="4"/>`;
    const a = -wd.amber;
    g += `<path d="M ${X(a)} ${Y(L)} A ${L * k} ${L * k} 0 0 1 ${X(a + L)} ${Y(0)}" fill="none" stroke="${INK2}" stroke-width="2" stroke-dasharray="6 5"/>`;
    g += `<line x1="${X(a)}" y1="${Y(0)}" x2="${X(a)}" y2="${Y(L)}" stroke="${INK2}" stroke-width="3" stroke-dasharray="7 5"/>`;
  });
  g += t(800, 900, "Solid ladder: stood at the red edge it just touches the sleeve. Dashed: stood at the amber edge, it can tip into the sleeve.", 18, INK2, 'text-anchor="middle"');
  save("fig-ladders.png", W, H, g);
}

// ---- 4. Five documented incidents, replayed ----
{
  const W = 1600, H = 900;
  const cases: [string, string, number, number, number][] = [
    ["MI FACE Case 26 (F1)", "4800 V line, 22 ft 8 in up, 32 ft ladder", 690.9, 82, 975.4],
    ["Maine FACE 0203 (F2)", "line 26 ft 6 in up, ladder at 27 ft 3 in", 807.7, 249, 830.6],
    ["NIOSH 2007-155 Case 2 (F3)", "24 kV line, 21 ft up, ladder at 26 ft", 640.1, 289, 792.5],
    ["OSHA townhouse (F4), 32 ft", "lines about 25 ft up; tipped onto the line", 762, 366, 975.4],
    ["OSHA townhouse (F4), 31 ft reach", "same case, the reach the transcript gives", 762, 373.4, 944.9],
  ];
  const k = 0.8, ox = 640;
  const X = (d: number) => ox + d * k;
  let g = t(70, 60, "Five documented ladder contacts, replayed", 34, INK, 'font-weight="600"') +
    t(70, 96, "Wire height, ladder length and where the ladder stood, from the reports. 10 ft rule only. Each comes out red or amber.", 20);
  for (let d = 0; d <= 1100; d += 100) {
    g += `<line x1="${X(d)}" y1="150" x2="${X(d)}" y2="790" stroke="${GRID}"/>` + t(X(d), 815, `${d / 100}`, 16, INK2, 'text-anchor="middle"');
  }
  g += t(X(550), 848, "Distance of the ladder's foot from the line (m)", 18, INK2, 'text-anchor="middle"');
  cases.forEach(([name, sub, h, x, L], i) => {
    const y = 190 + i * 120;
    const wd = stationWidths({ red: 0, amber: 0 }, flatWire(h), L, RULE_CM, 3000);
    const v = classify(makeVerdict(), flatWire(h), L, RULE_CM, 0, x);
    g += t(70, y + 4, name, 21, INK, 'font-weight="600"') + t(70, y + 30, sub, 17, INK2);
    g += `<rect x="${X(0)}" y="${y - 14}" width="${Math.min(wd.amber, 1100) * k}" height="30" fill="${AMBER}"/>`;
    g += `<rect x="${X(0)}" y="${y - 14}" width="${wd.red * k}" height="30" fill="${RED}"/>`;
    g += `<rect x="${X(Math.min(wd.amber, 1100))}" y="${y - 14}" width="${(1100 - Math.min(wd.amber, 1100)) * k}" height="30" fill="${GREEN}" fill-opacity="0.35"/>`;
    g += `<line x1="${X(x)}" y1="${y - 28}" x2="${X(x)}" y2="${y + 30}" stroke="${INK}" stroke-width="4"/>`;
    g += t(X(x) + 10, y - 22, `${m(x)} m: ${v.band === "RED" ? "red" : "amber"}`, 17, INK, 'font-weight="600"');
  });
  save("fig-incidents.png", W, H, g);
}

// ---- 5. The hum while carrying ----
{
  const W = 1600, H = 700;
  const k = 0.5, ox = 140, base = 600;
  const X = (d: number) => ox + (1400 - d) * k * 0.95;
  const Y = (gn: number) => base - gn * 380;
  let g = t(70, 60, "Carrying the ladder in: the hum rises, and peaks in red", 34, INK, 'font-weight="600"') +
    t(70, 96, "Hum loudness from the engine (humGain), walking straight at the line from 14 m away with an 8 m ladder.", 20);
  const v = makeVerdict();
  let pts = "";
  const mid = w.frame.A;
  let prev = "";
  for (let d = 1400; d >= 0; d -= 5) {
    const x = mid.x + w.frame.u.x * w.cat.s0 + w.frame.n.x * d;
    const z = mid.z + w.frame.u.z * w.cat.s0 + w.frame.n.z * d;
    classify(v, w, 800, R, x, z);
    if (v.band !== prev) {
      prev = v.band;
    }
    const c = v.band === "RED" ? RED : v.band === "AMBER" ? AMBER : GREEN;
    g += `<rect x="${X(d)}" y="${base}" width="${5 * k * 0.95 + 0.5}" height="14" fill="${c}" ${v.band === "GREEN" ? 'fill-opacity="0.45"' : ""}/>`;
    pts += `${X(d)},${Y(humGain(v.band, v.mUp, v.mTip))} `;
    void latOf;
  }
  for (const gn of [0, 0.5, 1]) g += `<line x1="${ox}" x2="${X(0)}" y1="${Y(gn)}" y2="${Y(gn)}" stroke="${GRID}"/>` + t(ox - 12, Y(gn) + 6, String(gn), 16, INK2, 'text-anchor="end"');
  g += `<polyline points="${pts}" fill="none" stroke="${INK}" stroke-width="3"/>`;
  for (let d = 0; d <= 1400; d += 200) g += t(X(d), base + 44, `${d / 100}`, 16, INK2, 'text-anchor="middle"');
  g += t((ox + X(0)) / 2, base + 76, "Distance from the line (m)", 18, INK2, 'text-anchor="middle"');
  g += t(ox - 12, Y(1) - 24, "hum", 16, INK2, 'text-anchor="end"');
  save("fig-hum.png", W, H, g);
}
