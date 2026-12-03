// Makes the Lens sounds from scratch: 48 kHz, 16-bit, mono WAV. Run: node sounds.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const RATE = 48000;
const out = fileURLToPath(new URL("../Assets/Audio/", import.meta.url));
mkdirSync(out, { recursive: true });

let seed = 1;
function noise() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return (seed / 4294967296) * 2 - 1;
}

function write(name, seconds, fn) {
  const n = Math.round(seconds * RATE);
  const raw = Array.from({ length: n }, (_, i) => fn(i / RATE));
  const peak = Math.max(...raw.map(Math.abs));
  const b = Buffer.alloc(44 + n * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n * 2, 4); b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write("data", 36); b.writeUInt32LE(n * 2, 40);
  raw.forEach((v, i) => b.writeInt16LE(Math.round((v / peak) * 0.8 * 32767), 44 + i * 2));
  writeFileSync(out + name, b);
  console.log(name, `${seconds} s`);
}

// Power hum: 120 Hz and its overtones. Every tone fits 2 s a whole number of times, so it loops cleanly.
const hum = (f) => (t) =>
  [1, 0.5, 0.35, 0.2, 0.12].reduce((v, k, i) => v + k * Math.sin(2 * Math.PI * f * (i + 1) * t), 0) *
  (1 + 0.08 * Math.sin(2 * Math.PI * 3 * t));
write("hum_low.wav", 2, hum(120));
write("hum_high.wav", 2, hum(180));

let burst = 0;
write("crackle.wav", 0.7, (t) => {
  if (Math.abs(noise()) > 0.996) burst = 1;
  burst *= 0.985;
  return noise() * burst * Math.exp(-3 * t);
});
write("thud.wav", 0.6, (t) =>
  Math.sin(2 * Math.PI * (45 * t + (40 / 12) * (1 - Math.exp(-12 * t)))) * Math.exp(-9 * t) + 0.15 * noise() * Math.exp(-45 * t));
write("chime.wav", 1.2, (t) => {
  const note = (f, at) => (t < at ? 0 : Math.sin(2 * Math.PI * f * (t - at)) * Math.exp(-4 * (t - at)) * Math.min(1, (t - at) * 200));
  return note(523.25, 0) + note(783.99, 0.14);
});
