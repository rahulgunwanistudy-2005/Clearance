import { Frame } from "../Core/engine";

/**
 * Lens Studio's AudioComponent has no pitch setting, so the hum is two loops, one at
 * pitch 1.0 and one at 1.5, blended by the engine's pitch value.
 */
export class SoundView {
  readonly hum: { gain: number; pitch: number } = { gain: 0, pitch: 1 };
  private readonly low: AudioComponent;
  private readonly high: AudioComponent;
  private readonly shot: AudioComponent;
  private readonly humObject: SceneObject;
  private readonly shotObject: SceneObject;
  private contacted = false;
  private landed = false;
  private wasReady = false;

  constructor(
    root: SceneObject, humLow: AudioTrackAsset, humHigh: AudioTrackAsset,
    private readonly crackle: AudioTrackAsset, private readonly thud: AudioTrackAsset,
    private readonly chime: AudioTrackAsset
  ) {
    this.humObject = global.scene.createSceneObject("Hum");
    this.humObject.setParent(root);
    this.shotObject = global.scene.createSceneObject("Shot");
    this.shotObject.setParent(root);
    this.low = this.source(this.humObject, humLow);
    this.high = this.source(this.humObject, humHigh);
    this.shot = this.source(this.shotObject, crackle);
  }

  private source(o: SceneObject, track: AudioTrackAsset): AudioComponent {
    const a = o.createComponent("Component.AudioComponent") as AudioComponent;
    a.playbackMode = Audio.PlaybackMode.LowLatency;
    a.audioTrack = track;
    a.spatialAudio.enabled = true;
    a.spatialAudio.positionEffect.enabled = true;
    // Loudness comes from the engine, so distance must not change it as well.
    a.spatialAudio.distanceEffect.enabled = false;
    return a;
  }

  render(f: Frame): void {
    const g = f.hum.gain;
    this.hum.gain = g;
    this.hum.pitch = f.hum.pitch;
    const high = (f.hum.pitch - 1) / 0.5;
    this.loop(this.low, g * (1 - high));
    this.loop(this.high, g * high);
    if (g > 0) this.humObject.getTransform().setWorldPosition(new vec3(f.hum.pos.x, f.hum.pos.y, f.hum.pos.z));
    const c = f.tip.run ? f.tip.run.contact : null;
    if (f.tip.contacted && !this.contacted && c) this.play(this.crackle, new vec3(c.spark.x, c.spark.y, c.spark.z));
    if (f.tip.landed && !this.landed && f.tip.run) {
      const p = f.tip.run;
      this.play(this.thud, new vec3(p.foot.x + p.dirX * p.L, p.foot.y, p.foot.z + p.dirZ * p.L));
    }
    const ready = f.phase === "ready";
    if (ready && !this.wasReady) this.play(this.chime, new vec3(f.here.pos.x, f.here.pos.y + 100, f.here.pos.z));
    this.contacted = f.tip.contacted;
    this.landed = f.tip.landed;
    this.wasReady = ready;
  }

  private loop(a: AudioComponent, volume: number): void {
    a.volume = volume;
    if (volume > 0.001 && !a.isPlaying()) a.play(-1);
    else if (volume <= 0.001 && a.isPlaying()) a.stop(false);
  }

  private play(track: AudioTrackAsset, at: vec3): void {
    this.shotObject.getTransform().setWorldPosition(at);
    this.shot.audioTrack = track;
    this.shot.volume = 0.8;
    this.shot.play(1);
  }
}
