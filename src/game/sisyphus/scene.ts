import { SisyphusController } from './controller';
import figureUrl from '../art/sisyphus.webp?url';
import stoneUrl from '../art/boulder.webp?url';
import mountainUrl from '../art/Monochrome Pixel Mountain and Twisted Tree.webp?url';
import bracedUrl from '../art/assets/push-braced.webp?url';
import stumbleUrl from '../art/assets/stumble.webp?url';
import skyUrl from '../art/newlandnight.webp?url';
import alternateUrl from '../art/assets/push-alternate.webp?url';
import middleUrl from '../art/assets/push-middle.webp?url';
const ridge = [[0,715],[200,660],[390,616],[540,566],[700,519],[850,475],[1000,427],[1170,377],[1320,326],[1460,269],[1580,210],[1700,151],[1800,117],[1830,109]];
function ground(x: number) {
  for (let i = 1; i < ridge.length; i++) {
    const [x1,y1] = ridge[i-1], [x2,y2] = ridge[i];
    if (x <= x2) return y1 + (x-x1)*(y2-y1)/(x2-x1);
  }
  return ridge[ridge.length-1][1];
}
const walk = [1,7,6,7];
const stoneSize = 222;
const actorSize = 158;

export class SisyphusScene {
  private ctx: CanvasRenderingContext2D;
  private observer: ResizeObserver;
  private images: HTMLImageElement[] = [];
  private failed = false;
  private destroyed = false;
  private outline: number[][] = [];

  constructor(private canvas: HTMLCanvasElement, private motion: SisyphusController) {
    this.ctx = canvas.getContext('2d')!;
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
    Promise.all([mountainUrl,figureUrl,stoneUrl,bracedUrl,stumbleUrl,skyUrl,alternateUrl,middleUrl].map(async url => {
      const image = new Image();
      image.src = url;
      await image.decode();
      return image;
    })).then(images => {
      if (this.destroyed) return;
      this.images = images;
      // Measure the actual stone silhouette once, including its transparent margins.
      const mask = document.createElement('canvas');
      mask.width = mask.height = stoneSize;
      const ctx = mask.getContext('2d')!;
      ctx.drawImage(images[2],0,0,stoneSize,stoneSize);
      const pixels = ctx.getImageData(0,0,stoneSize,stoneSize).data;
      for (let y=0; y<stoneSize; y+=2) {
        let first=stoneSize, last=-1;
        for (let x=0; x<stoneSize; x++) {
          if (pixels[(y*stoneSize+x)*4+3]>128) { first=Math.min(first,x);last=x; }
        }
        if(last>=0) this.outline.push([first-stoneSize/2,y-stoneSize/2],[last-stoneSize/2,y-stoneSize/2]);
      }
      this.draw();
    }).catch(()=>{this.failed=true;this.draw();});
    this.resize();
  }

  private resize() {
    const ratio=Math.min(devicePixelRatio || 1, 1.5, 1800/Math.max(1,this.canvas.clientWidth));
    this.canvas.width=Math.round(this.canvas.clientWidth*ratio);
    this.canvas.height=Math.round(this.canvas.clientHeight*ratio);
    this.draw();
  }

  draw() {
    if(this.destroyed || !this.canvas.width || !this.canvas.height) return;
    const c=this.ctx, m=this.motion, w=this.canvas.width,h=this.canvas.height;
    c.setTransform(1,0,0,1,0,0);
    c.fillStyle='#080808'; c.fillRect(0,0,w,h);
    if(!this.images.length) {
      c.fillStyle='#aaa';c.fillText(this.failed?'Artwork could not load.':'Loading…',20,30);return;
    }
    const mountain = this.images[0];
    const progress = m.progress;
    const rockX = 560 + progress * 1240;
    // Track along the average slope so the camera never bobs with a footstep.
    const viewWidth = 1190;
    const scale = w / viewWidth;
    const viewHeight = h / scale;
    const cameraProgress = m.figureProgress;
    const trackY = ground(560) + (ground(1800) - ground(560)) * cameraProgress;
    const top = Math.min(trackY - viewHeight * 0.68, mountain.height - viewHeight);
    const left = Math.max(0, Math.min(560 + cameraProgress * 1240 - viewWidth * 0.55, mountain.width - viewWidth));

    const sky = this.images[5];
    const skyScale = Math.max(w / sky.width, h / sky.height) * 1.12;
    const skyWidth = sky.width * skyScale, skyHeight = sky.height * skyScale;
    const skyX = (w - skyWidth) * (0.42 + 0.4 * cameraProgress);
    const skyY = (h - skyHeight) * (1 - cameraProgress);
    c.globalAlpha = 0.72;
    c.drawImage(sky, skyX, skyY, skyWidth, skyHeight);
    c.globalAlpha = 1;
    c.setTransform(scale, 0, 0, scale, -left * scale, -top * scale);
    c.drawImage(mountain, 0, 0);
    const angle=m.progress*1240/(stoneSize*0.426), cos=Math.cos(angle),sin=Math.sin(angle);
    let rockY=Infinity;
    for(const [x,y] of this.outline) {
      const dx=x*cos-y*sin, dy=x*sin+y*cos;
      rockY=Math.min(rockY,ground(rockX+dx)-dy);
    }
    const falling=m.state==='FALLING'||m.state==='RESETTING';
    const pose=falling?4:m.state==='PUSHING'?walk[Math.floor(m.pushSeconds / 0.38) % walk.length]:m.state==='STRUGGLING'?3:1;
    const palmX=(falling?.66:.96)*actorSize, palmY=(falling?.27:.20)*actorSize;
    const footX=(falling?.13:pose===7?.46:.63)*actorSize, footY=(falling?.96:pose===7?.95:.9)*actorSize;
    const lean = falling ? 0 : (2.5 + (m.state === 'PUSHING' ? 0.7 * (1 - m.pushDrive / 2.44) : 0)) * Math.PI / 180;
    const dx = palmX - footX, dy = palmY - footY;
    const reachX = dx * Math.cos(lean) - dy * Math.sin(lean);
    const reachY = dx * Math.sin(lean) + dy * Math.cos(lean);
    // Place the rotated palm on the downhill edge with the foot planted on the ridge.
    let plantedX = rockX - stoneSize / 2 - reachX;
    for (let i = 0; i < 3; i++) {
      const handY = ground(plantedX) + reachY - rockY;
      let edge = Infinity;
      for (const [x,y] of this.outline) {
        if (Math.abs(x*sin + y*cos - handY) < 5) edge = Math.min(edge, x*cos - y*sin);
      }
      plantedX = rockX + (Number.isFinite(edge) ? edge : -stoneSize * 0.4) - reachX + 3;
    }
    c.save();
    c.translate(plantedX, ground(plantedX));
    c.rotate(lean);
    c.drawImage(this.images[pose], -footX, -footY, actorSize, actorSize);
    c.restore();
    c.translate(rockX,rockY);c.rotate(angle);
    c.drawImage(this.images[2],-stoneSize/2,-stoneSize/2,stoneSize,stoneSize);
  }
  destroy(){this.destroyed=true;this.observer.disconnect();this.images=[];}
}
