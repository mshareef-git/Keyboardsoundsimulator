export type State = 'IDLE' | 'PUSHING' | 'STRUGGLING' | 'SLIPPING' | 'SUMMIT' | 'FALLING' | 'RESETTING';
const clamp = (n: number) => Math.max(0, Math.min(1, n));
/** Independent simulation. All speeds are per second; no DOM or typing dependencies. */
export class SisyphusController {
  state: State = 'IDLE';
  progress = 0;
  figureProgress = 0;
  speed = 1;
  pushSeconds = 0;
  time = 0;
  paused = false;
  slipAcceleration = 0.012;
  private velocity = 0;
  private stateTime = 0;
  private summitRequested = false;
  setState(state: State) {
    this.state = state;
    this.stateTime = 0;
    this.velocity = 0;
    this.summitRequested = false;
  }
  get pushDrive() {
    // Each planted foot takes the load briefly before the stone rolls.
    const phase = (this.pushSeconds % 0.76) / 0.76;
    return phase < 0.18 ? 0 : 1.22 * (1 - Math.cos(2 * Math.PI * (phase - 0.18) / 0.82));
  }
  push() { this.pushSeconds = 0; this.setState('PUSHING'); }
  stop() { this.setState('IDLE'); }
  struggle() { this.setState('STRUGGLING'); }
  slip() { this.setState('SLIPPING'); }
  fall() { this.setState('FALLING'); }
  summit() { this.push(); this.summitRequested = true; }
  reset() { this.setState('RESETTING'); }
  pause() { this.paused = true; }
  resume() { this.paused = false; }
  seek(progress: number) {
    this.pushSeconds = 0;
    this.progress = this.figureProgress = clamp(progress);
    this.setState('IDLE');
  }
  update(dt: number) {
    if (this.paused || !Number.isFinite(dt) || dt <= 0) return;
    dt = Math.min(dt, 0.05);
    this.time += dt;
    this.stateTime += dt;
    if (this.state === 'PUSHING') {
      this.pushSeconds += dt;
      this.velocity += ((this.summitRequested ? 0.22 : 0.035) * this.speed - this.velocity) * (1 - Math.exp(-dt * 3));
      this.progress = clamp(this.progress + this.velocity * dt * this.pushDrive);
      if (this.progress === 1) this.setState('SUMMIT');
    } else if (this.state === 'SLIPPING' || this.state === 'FALLING') {
      this.velocity += dt * (this.state === 'FALLING' ? 0.42 : this.slipAcceleration);
      this.progress = clamp(this.progress - this.velocity * dt);
      if (this.progress === 0 && this.stateTime > 0.4) this.reset();
    } else if (this.state === 'SUMMIT' && this.stateTime > 1.4) {
      this.fall();
    } else if (this.state === 'RESETTING') {
      this.progress = Math.max(0, this.progress - dt * 0.5);
      if (this.progress === 0 && this.figureProgress < 0.001) { this.figureProgress = 0; this.stop(); }
    }
    // The boulder forces him downhill as one contact-constrained pair.
    // Independent lag allowed the stone to overtake and pass through his body.
    if (['FALLING', 'SLIPPING', 'RESETTING'].includes(this.state)) {
      this.figureProgress = this.progress;
    } else {
      this.figureProgress += (this.progress - this.figureProgress) * (1 - Math.exp(-dt * 4));
    }
  }
}
