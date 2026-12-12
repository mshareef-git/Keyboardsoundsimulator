// Virtual Tactile Keyboard Stage Renderer - Sub-millisecond Keycaps & Responsive Scaling
import { 
  KEY_PRESETS, 
  KEYBOARD_CASE_COLORS, 
  CODE_TO_KEY_INFO, 
  parseKLELayout, 
  type KeyCapData, 
  type ParsedKeyboardLayout 
} from '../data/keyboards';

export type KeyPressCallback = (ansiCode: string, scancode: string, char: string | null) => void;

export class KeyboardRenderer {
  private containerEl: HTMLElement;
  private currentPresetId: string = 'oblivion_fullsize';
  private currentCaseColorId: string = 'charcoal';
  private currentLayout: ParsedKeyboardLayout | null = null;
  private keyElements: Map<string, HTMLElement[]> = new Map(); // ANSI name or code -> elements
  private codeToScancode: Map<string, string> = new Map();
  private onKeyPressCallback: KeyPressCallback | null = null;

  // Base unit size in pixels
  private keySize: number = 46;

  constructor(containerEl: HTMLElement) {
    this.containerEl = containerEl;
    this.buildCodeMappings();
    this.loadPreset(this.currentPresetId);

    // Responsive recalculation on resize with debouncing to protect main thread
    let resizeTimer: number | null = null;
    window.addEventListener('resize', () => {
      if (resizeTimer !== null) clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resizeTimer = null;
        this.render();
      }, 100);
    }, { passive: true });
  }

  private buildCodeMappings(): void {
    this.codeToScancode.clear();
    for (const [code, info] of Object.entries(CODE_TO_KEY_INFO)) {
      this.codeToScancode.set(code, info.scancode);
    }
  }

  public getScancodeForCode(code: string): string | null {
    return this.codeToScancode.get(code) || null;
  }

  public setOnKeyPress(cb: KeyPressCallback): void {
    this.onKeyPressCallback = cb;
  }

  public setPreset(presetId: string): void {
    if (this.currentPresetId !== presetId || !this.currentLayout) {
      this.currentPresetId = presetId;
      this.loadPreset(presetId);
    }
  }

  public setCaseColor(caseColorId: string): void {
    if (this.currentCaseColorId !== caseColorId) {
      this.currentCaseColorId = caseColorId;
      const caseOpt = KEYBOARD_CASE_COLORS.find(c => c.id === caseColorId);
      if (caseOpt) {
        const caseEl = this.containerEl.querySelector('.kbsim-case') as HTMLElement;
        if (caseEl) {
          caseEl.style.background = caseOpt.background;
        }
      }
    }
  }

  private loadPreset(presetId: string): void {
    const preset = KEY_PRESETS.find(p => p.id === presetId) || KEY_PRESETS[0];
    this.currentLayout = parseKLELayout(preset.id, preset.name, preset.kle);
    this.render();
  }

  /**
   * High-Performance DOM Renderer for Virtual Keyboard
   */
  public render(): void {
    if (!this.currentLayout || !this.containerEl) return;

    const modelLabel = document.getElementById('keyboard-model-label');
    if (modelLabel && this.currentLayout) {
      modelLabel.textContent = `Mechanical Keyboard • ${this.currentLayout.name}`;
    }

    // Calculate dynamic responsive key size based on container width & screen
    const wrapEl = this.containerEl.closest('.keyboard-scroll-wrap') as HTMLElement;
    const availableW = wrapEl && wrapEl.clientWidth > 100 ? wrapEl.clientWidth - 16 : 640;
    const layoutUnits = this.currentLayout.keyboardWidth + 0.6;
    
    let calculatedSize = Math.floor(availableW / layoutUnits);
    if (window.innerWidth <= 480) {
      this.keySize = Math.max(24, calculatedSize);
    } else if (window.innerWidth <= 640) {
      this.keySize = Math.max(20, Math.min(26, calculatedSize));
    } else if (window.innerWidth <= 1024) {
      this.keySize = Math.max(22, Math.min(28, calculatedSize));
    } else {
      this.keySize = Math.max(24, Math.min(32, calculatedSize));
    }

    this.containerEl.innerHTML = '';
    this.keyElements.clear();

    const caseOpt = KEYBOARD_CASE_COLORS.find(c => c.id === this.currentCaseColorId) || KEYBOARD_CASE_COLORS[0];
    const borderWidth = 0.28;
    const borderHeight = 0.28;

    const totalWidthPx = (this.currentLayout.keyboardWidth + borderWidth * 2) * this.keySize;
    const totalHeightPx = (this.currentLayout.keyboardHeight + borderHeight * 2) * this.keySize;

    // Outer Case / Chassis
    const caseWrap = document.createElement('div');
    caseWrap.className = 'kbsim-case';
    caseWrap.style.width = `${totalWidthPx}px`;
    caseWrap.style.height = `${totalHeightPx}px`;
    caseWrap.style.background = caseOpt.background;

    // Keys Container Frame
    const keysFrame = document.createElement('div');
    keysFrame.className = 'kbsim-keys-frame';
    keysFrame.style.left = `${borderWidth * this.keySize}px`;
    keysFrame.style.top = `${borderHeight * this.keySize}px`;
    keysFrame.style.width = `${this.currentLayout.keyboardWidth * this.keySize}px`;
    keysFrame.style.height = `${this.currentLayout.keyboardHeight * this.keySize}px`;

    const fragment = document.createDocumentFragment();

    // Render individual keys
    this.currentLayout.keys.forEach((keyData) => {
      const keycap = this.createKeyElement(keyData);
      fragment.appendChild(keycap);

      // Register into lookup map by ANSI class name
      if (keyData.class) {
        const existing = this.keyElements.get(keyData.class) || [];
        existing.push(keycap);
        this.keyElements.set(keyData.class, existing);
      }
    });

    keysFrame.appendChild(fragment);
    caseWrap.appendChild(keysFrame);
    this.containerEl.appendChild(caseWrap);
  }

  private createKeyElement(keyData: KeyCapData): HTMLElement {
    const keycap = document.createElement('div');
    keycap.className = `kbsim-keycap ${keyData.class || ''}`;
    keycap.style.left = `${keyData.x * this.keySize}px`;
    keycap.style.top = `${keyData.y * this.keySize}px`;
    keycap.style.width = `${keyData.width * this.keySize}px`;
    keycap.style.height = `${keyData.height * this.keySize}px`;
    keycap.style.touchAction = 'manipulation';

    const keyBody = document.createElement('div');
    keyBody.className = 'kbsim-key-body';
    if (keyData.keybordercolor) {
      keyBody.style.backgroundColor = keyData.keybordercolor;
    }

    const keySurface = document.createElement('div');
    keySurface.className = 'kbsim-key-surface';
    if (keyData.keytopcolor) {
      keySurface.style.backgroundColor = keyData.keytopcolor;
    }

    const keyLegends = document.createElement('div');
    keyLegends.className = 'kbsim-keylegends';

    if (keyData.textcolor) {
      keyLegends.style.color = keyData.textcolor;
    }

    if (keyData.legend) {
      const mainLegend = document.createElement('span');
      mainLegend.className = 'kbsim-legend';
      mainLegend.textContent = keyData.legend;
      keyLegends.appendChild(mainLegend);
    }

    if (keyData.sublegend) {
      const subLegend = document.createElement('span');
      subLegend.className = 'kbsim-sublegend';
      subLegend.textContent = keyData.sublegend;
      keyLegends.appendChild(subLegend);
    }

    keySurface.appendChild(keyLegends);
    keyBody.appendChild(keySurface);
    keycap.appendChild(keyBody);

    // Pointer event bindings
    const handlePress = (e: Event) => {
      e.preventDefault();
      if (e instanceof PointerEvent && keycap.setPointerCapture) {
        try {
          keycap.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
      this.triggerKeyVisualPress(keycap, true);
      
      const scancode = this.getScancodeForAnsi(keyData.class) || '57';
      let char: string | null = null;
      if (keyData.sublegend?.length === 1) {
        char = keyData.sublegend;
      } else if (keyData.legend && keyData.legend.length === 1) {
        char = keyData.legend.toLowerCase();
      } else if (keyData.class === 'SPACE') {
        char = ' ';
      }

      if (this.onKeyPressCallback) {
        this.onKeyPressCallback(keyData.class, scancode, char);
      }
    };

    const handleRelease = () => {
      this.triggerKeyVisualPress(keycap, false);
    };

    keycap.addEventListener('pointerdown', handlePress);
    keycap.addEventListener('pointerup', handleRelease);
    keycap.addEventListener('pointercancel', handleRelease);
    keycap.addEventListener('lostpointercapture', handleRelease);

    return keycap;
  }

  private triggerKeyVisualPress(keycap: HTMLElement, pressed: boolean): void {
    if (pressed) {
      keycap.classList.add('is-pressed');
    } else {
      keycap.classList.remove('is-pressed');
    }
  }

  public setKeyPressed(code: string, isPressed: boolean): void {
    const keyInfo = CODE_TO_KEY_INFO[code];
    if (!keyInfo) return;

    const elements = this.keyElements.get(keyInfo.ansiName);
    if (elements && elements.length > 0) {
      elements.forEach(el => this.triggerKeyVisualPress(el, isPressed));
    }
  }

  public clearAllPressed(): void {
    this.containerEl.querySelectorAll('.kbsim-keycap.is-pressed').forEach(el => {
      this.triggerKeyVisualPress(el as HTMLElement, false);
    });
  }

  private getScancodeForAnsi(ansiName: string): string | null {
    for (const [code, info] of Object.entries(CODE_TO_KEY_INFO)) {
      if (info.ansiName === ansiName) {
        return info.scancode;
      }
    }
    return null;
  }
}
