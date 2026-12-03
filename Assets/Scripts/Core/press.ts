/** Turns held/not-held into single presses, at most one per gap. */
export class PressDetector {
  private was = false;
  private last = -Infinity;

  constructor(private readonly gapS = 0.25) {}

  /** True on the frame a new press starts. onUi presses are swallowed. */
  update(held: boolean, onUi: boolean, now: number): boolean {
    const rising = held && !this.was;
    this.was = held;
    if (!rising || onUi || now - this.last < this.gapS) return false;
    this.last = now;
    return true;
  }
}
