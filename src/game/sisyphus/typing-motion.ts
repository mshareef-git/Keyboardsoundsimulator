import { SisyphusController } from './controller';
/** Typing activity changes only the illustration, never text or typing scores. */
export class TypingMotion {
  readonly motion = new SisyphusController();
  struggleAfter = 1;
  slipAfter = 3;
  private quiet = Infinity;
  private cadence = 1;
  private target = 0;
  private complete = false;
  private repeatClimb = false;
  activity() {
    if (this.complete) return;
    if (Number.isFinite(this.quiet) && this.quiet > 0.03 && this.quiet < 2) {
      this.cadence += (Math.min(3, Math.max(0.4, 0.2 / this.quiet)) - this.cadence) * 0.25;
    }
    this.quiet = 0;
    if (!['PUSHING', 'FALLING', 'RESETTING', 'SUMMIT'].includes(this.motion.state)) this.motion.push();
  }
  progress(value: number) { this.target = Math.min(0.985, Math.max(0, value)); }
  finish() {
    this.complete = true;
    if (this.motion.state === 'SUMMIT') return;
    if (this.motion.state === 'PUSHING' && this.motion.progress >= 0.96) this.motion.summit();
    else this.motion.fall();
  }
  reset(repeatClimb = this.repeatClimb) {
    this.repeatClimb = repeatClimb; this.complete = false; this.target = 0; this.quiet = Infinity; this.cadence = 1;
    this.motion.seek(0);
  }
  update(dt: number) {
    dt = Math.min(0.05, Math.max(0, dt));
    this.quiet += dt;
    const m = this.motion;
    const descending = ['FALLING', 'RESETTING', 'SUMMIT'].includes(m.state);
    if (!this.complete && !descending && Number.isFinite(this.quiet)) {
      if (this.quiet > this.slipAfter && m.state !== 'SLIPPING') m.slip();
      else if (this.quiet > this.struggleAfter && this.quiet <= this.slipAfter && m.state !== 'STRUGGLING') m.struggle();
      else if (this.quiet <= this.struggleAfter && m.state !== 'PUSHING') m.push();
    }
    m.speed += ((this.cadence * Math.max(0.15, 1 - this.quiet / this.struggleAfter)) - m.speed) * (1 - Math.exp(-dt * 5));
    m.speed = Math.max(0.1, m.speed);
    const before = m.progress;
    m.update(dt);
    if (!this.repeatClimb && !this.complete && m.state === 'PUSHING') {
      // Session progress supplies the destination; activity supplies the effort.
      // Returning after a pause catches up smoothly instead of teleporting.
      m.progress = before + (this.target - before) * (1 - Math.exp(-dt * 3 * m.pushDrive));
    }
  }
}
