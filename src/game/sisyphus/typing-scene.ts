import { TypingMotion } from './typing-motion';
import { SisyphusScene } from './scene';
export class TypingScene extends TypingMotion {
  private scene: SisyphusScene;
  private frame = 0;
  private last = 0;
  private visible = true;
  private observer: IntersectionObserver;
  private abort = new AbortController();
  private reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private status: HTMLElement | null;
  constructor(private canvas: HTMLCanvasElement) {
    super(); this.scene = new SisyphusScene(canvas, this.motion);
    this.status = document.getElementById('ascent-status');
    this.observer = new IntersectionObserver(entries => {this.visible=entries[0].isIntersecting;this.schedule();});
    this.observer.observe(canvas);
    document.addEventListener('visibilitychange',()=>this.schedule(),{signal:this.abort.signal});
    window.addEventListener('pagehide',()=>this.destroy(),{once:true,signal:this.abort.signal});
    this.schedule();
  }
  private schedule() {
    cancelAnimationFrame(this.frame);this.last=0;
    if(this.visible&&!document.hidden)this.frame=requestAnimationFrame(this.tick);
  }
  private tick = (now:number) => {
    this.update(this.last?(now-this.last)/1000:0); this.last=now;
    // Reduced-motion users see a still scene, with a textual activity indicator.
    if (!this.reduced) this.scene.draw();
    if(this.status){const text=this.motion.state.toLowerCase();if(this.status.textContent!==text)this.status.textContent=text;}
    this.frame=requestAnimationFrame(this.tick);
  };
  destroy(){cancelAnimationFrame(this.frame);this.observer.disconnect();this.abort.abort();this.scene.destroy();}
}
