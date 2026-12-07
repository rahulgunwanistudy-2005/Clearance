// Editor-side recording helpers kept on globalThis. Runs as an async function body.
const g: any = globalThis; const A: any = args;
const P: any = await import('LensStudio:Preview');
const LP: any = await import('LensStudio:LensPreview');
const Engine: any = await import(('LensStudio:' + 'Engine') as any);
if (!g.__clrRec || g.__clrRec.isDisposed) {
  const o = new LP.LensPreviewOptions();
  o.tag = 'ClearanceRec';
  g.__clrRec = new LP.LensPreview(pluginSystem, o);
}
const p = g.__clrRec;
if (A.configure) {
  const cfg = new P.Config();
  cfg.device = A.mobile ? Engine.Device.presets.withoutSimulation : Engine.Device.presets.stereo[0];
  const input = new P.Input();
  input.type = P.StreamType.Interactive;
  const scenes = await P.allScenes();
  input.sourcePath = scenes.find((s: any) => /Sunlit Outdoor$/.test(s.sourcePath.toString())).sourcePath;
  cfg.input = input;
  p.config = cfg;
  p.muted = true;
  p.clockType = 1;
  p.setViewport(new Editor.Size(A.w ?? 1080, A.h ?? 1350));
}
g.__clrLook = (pos: number[], at: number[]) => {
  const dx = at[0] - pos[0], dy = at[1] - pos[1], dz = at[2] - pos[2];
  const yaw = Math.atan2(-dx, -dz);
  const pitch = Math.atan2(dy, Math.sqrt(dx * dx + dz * dz));
  const q = quat.angleAxis(yaw, new vec3(0, 1, 0)).multiply(quat.angleAxis(pitch, new vec3(1, 0, 0)));
  p.pose = mat4.compose(new vec3(pos[0], pos[1], pos[2]), q, new vec3(1, 1, 1));
};
if (A.pos) g.__clrLook(A.pos, A.at);
if (A.refresh) p.refresh();
if (A.shot) {
  g.__clrShot = 'pending';
  p.screenshot().then((im: any) => { im.save(new Editor.Path(A.shot)); g.__clrShot = 'saved'; }, (e: any) => { g.__clrShot = 'err ' + e; });
}
return { pose: String(p.pose), clock: p.clockType };
