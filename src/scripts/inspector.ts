// Developer KeyboardEvent Telemetry Inspector

export interface KeyboardEventSnapshot {
  code: string;
  key: string;
  keyCode: number;
  location: string;
  repeat: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  metaKey: boolean;
  scancode: string | null;
  timestamp: string;
}

export class EventInspector {
  private drawerEl: HTMLElement | null = null;
  private isOpen: boolean = false;
  private lastEvent: KeyboardEventSnapshot | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.drawerEl = document.getElementById('event-inspector-drawer');
    }
  }

  public toggle(): boolean {
    this.isOpen = !this.isOpen;
    if (this.drawerEl) {
      this.drawerEl.classList.toggle('open', this.isOpen);
    }
    return this.isOpen;
  }

  public close(): void {
    this.isOpen = false;
    if (this.drawerEl) {
      this.drawerEl.classList.remove('open');
    }
  }

  public inspectEvent(e: KeyboardEvent, scancode: string | null): void {
    const locNames = ['Standard', 'Left', 'Right', 'Numpad', 'Mobile'];
    const snapshot: KeyboardEventSnapshot = {
      code: e.code || 'Unknown',
      key: e.key || 'Unknown',
      keyCode: e.keyCode || 0,
      location: locNames[e.location] || `Loc(${e.location})`,
      repeat: e.repeat || false,
      ctrlKey: e.ctrlKey || false,
      altKey: e.altKey || false,
      shiftKey: e.shiftKey || false,
      metaKey: e.metaKey || false,
      scancode: scancode || 'N/A',
      timestamp: new Date().toISOString().split('T')[1].slice(0, 12)
    };

    this.lastEvent = snapshot;

    if (this.isOpen) {
      this.render();
    }
  }

  public render(): void {
    if (!this.lastEvent) return;

    const setVal = (id: string, val: string) => {
      const el = document.getElementById(`insp-${id}`);
      if (el) el.textContent = val;
    };

    setVal('code', this.lastEvent.code);
    setVal('key', this.lastEvent.key);
    setVal('scancode', this.lastEvent.scancode || 'N/A');
    setVal('location', this.lastEvent.location);
    setVal('repeat', this.lastEvent.repeat ? 'true' : 'false');
    setVal('type', 'keydown');
    
    const mods: string[] = [];
    if (this.lastEvent.ctrlKey) mods.push('Ctrl');
    if (this.lastEvent.altKey) mods.push('Alt');
    if (this.lastEvent.shiftKey) mods.push('Shift');
    if (this.lastEvent.metaKey) mods.push('Meta');
    setVal('modifiers', mods.length > 0 ? mods.join(' + ') : 'None');
  }
}
