// Plays a camera path on the recording preview and records it. Returns at once.
// args: { keys: [{pos:[x,y,z], at:[x,y,z], move:s, hold:s}], ratio: sim s per real s, out: path, tailMs }
const g: any = globalThis; let A: any = args;
if (A.file) { const FS: any = await import('LensStudio:FileSystem'); A = JSON.parse(FS.readFile(new Editor.Path(A.file))); }
const p = g.__clrRec;
if (g.__clrIv) { clearInterval(g.__clrIv); g.__clrIv = null; }
const keys: any[] = A.keys;
const ratio: number = A.ratio ?? 0.34;
// Timeline in sim seconds: each key starts with its move (from the previous key) then holds.
let total = 0;
const segs: any[] = [];
for (let i = 0; i < keys.length; i++) {
  const k = keys[i];
  const from = i === 0 ? k : keys[i - 1];
  segs.push({ t0: total, t1: total + (i === 0 ? 0 : k.move), from, to: k });
  total += (i === 0 ? 0 : k.move) + k.hold;
}
const ease = (u: number) => u * u * (3 - 2 * u);
const lerp = (a: number[], b: number[], u: number) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const poseAt = (t: number) => {
  let s = segs[0];
  for (const x of segs) if (t >= x.t0) s = x;
  const u = s.t1 > s.t0 ? Math.min(1, Math.max(0, (t - s.t0) / (s.t1 - s.t0))) : 1;
  const e = ease(u);
  return { pos: lerp(s.from.pos, s.to.pos, e), at: lerp(s.from.at, s.to.at, e) };
};
const first = poseAt(0);
g.__clrLook(first.pos, first.at);
g.__clrRecState = 'recording'; g.__t0 = Date.now();
const start = Date.now();
g.__clrIv = setInterval(() => {
  const t = ((Date.now() - start) / 1000) * ratio;
  const q = poseAt(Math.min(t, total));
  g.__clrLook(q.pos, q.at);
  if (t > total + 1) { clearInterval(g.__clrIv); g.__clrIv = null; }
}, 15);
p.recordVideo(Math.round(total * 1000 + (A.tailMs ?? 500))).then((v: any) => {
  try { v.save(new Editor.Path(A.out)); g.__clrRecState = 'saved in ' + (Date.now() - g.__t0); } catch (e) { g.__clrRecState = 'saveErr ' + e; }
}, (e: any) => { g.__clrRecState = 'err ' + e; });
return { simSeconds: total, estRealSeconds: total / ratio };
