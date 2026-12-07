// Sets the Demo path and play from a JSON file; the preview reloads the Lens.
const A: any = args;
const FS: any = await import('LensStudio:FileSystem');
const path = FS.readFile(new Editor.Path(A.file));
const model: any = pluginSystem.findInterface(Editor.Model.IModel);
const demo = model.project.scene.rootSceneObjects.find((o: any) => o.name === 'Demo');
const sc = demo.getComponent('ScriptComponent');
sc.play = A.play ?? true;
sc.path = A.play === false ? '' : path;
const g: any = globalThis;
if (g.__clrIv) { clearInterval(g.__clrIv); g.__clrIv = null; }
const k = JSON.parse(path).keys[0];
g.__clrLook(k.pos, k.at);
return { play: sc.play, len: sc.path.length };
