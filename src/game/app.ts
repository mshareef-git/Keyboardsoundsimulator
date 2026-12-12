// Master application coordinator for Keyloom
// Features sub-millisecond surgical DOM typing updates, requestAnimationFrame throttled dragging, zero-latency Web Audio buffers, and mobile responsiveness.

import { TypingScene } from './sisyphus/typing-scene';
import { storage, type StoredSession } from '../scripts/storage';
import { AudioEngine } from '../scripts/audio';
import { KeyboardRenderer } from '../scripts/keyboard';
import { TypingEngine, type TypingMetrics } from './typing';
import { EventInspector } from '../scripts/inspector';
import { SOUND_PACKS, type SoundPack } from '../data/sound-packs.generated';
import { AMBIENT_TRACKS, type AmbientTrack } from '../data/ambient-tracks';
import { CODE_TO_KEY_INFO, KEY_PRESETS, KEYBOARD_CASE_COLORS } from '../data/keyboards';
import { getAmbientEmoji } from '../data/sound-emojis';

export class KeyloomApp {
  private ascent: TypingScene | null = null;
  private resultsDelay: number | null = null;
  private audio: AudioEngine;
  private keyboard: KeyboardRenderer | null = null;
  private typing: TypingEngine;
  private inspector: EventInspector;
  private isZenModeActive: boolean = false;
  private activeSoundCategory: string = 'All';
  private soundSearchQuery: string = '';
  private activeAmbientCategory: string = 'All';

  // Surgical Typing DOM Cache (Zero innerHTML recreations during typing)
  private promptCharSpans: HTMLSpanElement[] = [];
  private lastRenderedPromptId: string = '';
  private lastActiveCharIndex: number = 0;

  // Freeform Centered Zen Mode State
  private zenChars: string[] = [];
  private zenStartTime: number | null = null;
  private zenTimerInterval: number | null = null;
  private zenElapsedSeconds: number = 0;

  constructor() {
    window.addEventListener('pageshow', event=>{
      if (event.persisted) location.reload();
    });
    const prefs = storage.getPreferences();

    // 1. Theme initialization
    this.applyTheme('dark');

    // 2. High-Performance Audio Engine initialization
    this.audio = new AudioEngine(prefs.soundPackId);
    this.audio.onAmbientError = () => {
      this.updateAmbientPlayButtonUI(false);
      storage.update({ambientPlaying:false});
    };
    const masterVol = prefs.soundVolume ?? 0.8;
    this.audio.setSoundVolume(masterVol);
    this.audio.setAmbientVolume(masterVol);
    this.audio.setMuted(prefs.soundMuted);

    if (prefs.ambientTrackId) {
      this.audio.setAmbientTrack(prefs.ambientTrackId);
      if (prefs.ambientPlaying) {
        this.audio.playAmbient();
      }
    }

    // 4. Typing Engine & Telemetry Inspector
    this.typing = new TypingEngine();
    this.inspector = new EventInspector();

    const ascentCanvas = document.getElementById('typing-sisyphus') as HTMLCanvasElement | null;
    if (ascentCanvas) this.ascent = new TypingScene(ascentCanvas);

    this.typing.setOnMetricsUpdate((metrics) => {
      if (metrics.totalKeystrokes === 0 && metrics.elapsedSeconds === 0) {
        this.ascent?.reset(this.typing.getTimedDuration() === 0);
        if (this.resultsDelay !== null) { clearTimeout(this.resultsDelay); this.resultsDelay = null; }
      }
      this.ascent?.progress(metrics.progressPercent / 100);
      this.updateTypingDOMSurgically();
      this.updateBotRunner(metrics);
    });

    this.typing.setOnSessionComplete((session) => {
      this.updateTypingDOMSurgically();
      this.ascent?.finish();
      this.resultsDelay = window.setTimeout(() => {
        this.resultsDelay = null;
        this.showResultsModal(session);
      }, 4200);
    });

    // 6. Bind hardware listeners, controls, and splitter
    this.bindHardwareKeyboard();
    this.bindStoryField();
    this.bindUIControls();

    this.renderInitialUI();
  }

  private applyTheme(theme: 'dark' | 'light'): void {
    document.documentElement.setAttribute('data-theme', theme);
    
    const sunSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`;
    const moonSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`;

    const iconHtml = theme === 'dark' ? sunSvg : moonSvg;

    const icon = document.getElementById('theme-toggle-icon');
    if (icon) icon.innerHTML = iconHtml;

    const zenIcon = document.getElementById('zen-theme-toggle-icon');
    if (zenIcon) zenIcon.innerHTML = iconHtml;
  }

  private toggleTheme(): void {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = current === 'dark' ? 'light' : 'dark';
    this.applyTheme(next);
    storage.update({ themeMode: next });
  }

  private renderInitialUI(): void {
    const pack = this.audio.getCurrentSoundPack();
    const track = this.audio.getCurrentAmbientTrack();

    this.updateSoundPackDisplay(pack);
    this.updateAmbientDisplay(track);
    this.updateMuteButtonUI(this.audio.getMuted());
    this.updateAmbientPlayButtonUI(this.audio.isAmbientActive());
    this.updateMasterVolumeUI(this.audio.getSoundVolume());

    this.buildTypingPromptDOM(true);
    this.updateBotRunner(this.typing.computeMetrics());
  }

  /**
   * Hardware Keyboard Interception with Passive Non-Blocking Listeners
   */
  private bindStoryField(): void {
    const field = document.querySelector<HTMLInputElement>('#story-input');
    if (!field) return;
    // Leave one deletable character so soft keyboards can backspace into the story.
    const anchor = '\u200b';
    field.value = anchor;
    field.addEventListener('focus', () => field.setSelectionRange(field.value.length, field.value.length));
    field.addEventListener('paste', event => event.preventDefault());
    field.addEventListener('input', event => {
      if ((event as InputEvent).isComposing) return;
      if ((event as InputEvent).inputType === 'deleteContentBackward') {
        this.routeTypingInput('', true);
      } else {
        for (const char of field.value.replace(anchor, '')) this.routeTypingInput(char);
      }
      field.value = anchor;
    });
    field.addEventListener('keydown', event => {
      if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
      if (event.code === 'Tab' && !event.shiftKey && this.typing.getCurrentIndex() > 0) {
        event.preventDefault();
        document.getElementById('btn-restart-typing')?.click();
      }
      if (event.code === 'Backspace') {
        event.preventDefault();
        this.routeTypingInput('', true);
      }
      const scan = CODE_TO_KEY_INFO[event.code]?.scancode;
      if (scan && !event.repeat) this.audio.playKeySound(scan);
    });
    window.addEventListener('resize', () => this.updateTypingDOMSurgically());
  }

  private bindHardwareKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      const scancode = CODE_TO_KEY_INFO[code]?.scancode || null;

      // Pass event to inspector
      this.inspector.inspectEvent(e, scancode);

      // Handle Escape key
      if (code === 'Escape') {
        if (this.isZenModeActive) {
          this.exitZenMode();
          return;
        }
        this.closeAllModals();
        return;
      }

      // If user is focused inside an input or select field, let native behavior proceed
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }

      if (document.querySelector('.modal-overlay.open')) return;
      if (target?.closest('button') && ['Space', 'Enter', 'Tab'].includes(code)) return;

      // Tab key shortcut: Reset test or clear zen
      if (code === 'Tab' && !e.shiftKey && this.typing.getCurrentIndex() > 0) {
        e.preventDefault();
        if (this.isZenModeActive) {
          this.clearZenMode();
        } else {
          this.typing.nextRandomPrompt();
          this.buildTypingPromptDOM(true);
          this.updateBotRunner(this.typing.computeMetrics());
        }
        return;
      }

      // Native shortcuts must not enter the typing or activity streams.
      if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;
      if (document.querySelector('.modal-overlay.open')) return;

      // Trigger visual key depression & mechanical sound
      if (scancode) {
        this.keyboard?.setKeyPressed(code, true);
        if (!e.repeat) {
          this.audio.playKeySound(scancode);
        }
      }

      if (e.repeat) {
        if (code === 'Space' || code === 'Backspace') e.preventDefault();
        return;
      }

      // Route typing input
      if (this.isZenModeActive) {
        if (code === 'Space') {
          e.preventDefault();
          this.handleZenInput(code, ' ');
          return;
        }
        if (code === 'Backspace') {
          e.preventDefault();
          this.handleZenInput(code, null);
          return;
        }
        if (code === 'Enter') {
          e.preventDefault();
          this.handleZenInput(code, '\n');
          return;
        }
        if (e.key && e.key.length === 1) {
          this.handleZenInput(code, e.key);
        }
      } else {
        if (code === 'Backspace') {
          e.preventDefault();
          this.routeTypingInput('', true);
        } else if (code === 'Space') {
          e.preventDefault();
          this.routeTypingInput(' ');
        } else if (e.key && e.key.length === 1) {
          this.routeTypingInput(e.key);
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keyboard?.setKeyPressed(e.code, false);
    });

    window.addEventListener('blur', () => {
      this.keyboard?.clearAllPressed();
    });
  }

  /**
   * Freeform Centered Zen Mode Input Handler
   */
  private routeTypingInput(char: string, backspace = false): void {
    this.ascent?.activity();
    this.typing.handleInput(char, backspace);
  }

  private handleZenInput(code: string, key: string | null): void {
    if (code === 'Backspace' || code === 'Enter' || (key && key.length === 1)) this.ascent?.activity();
    if (!this.zenStartTime) {
      this.zenStartTime = Date.now();
      this.zenTimerInterval = window.setInterval(() => {
        if (this.zenStartTime && this.isZenModeActive) {
          this.zenElapsedSeconds = Math.max(1, Math.round((Date.now() - this.zenStartTime) / 1000));
          this.updateZenStats();
        }
      }, 500);
    }

    if (code === 'Backspace') {
      if (this.zenChars.length > 0) {
        this.zenChars.pop();
        this.renderZenPrompt();
        this.updateZenStats();
      }
      return;
    }

    if (code === 'Enter' || key === '\n') {
      this.zenChars.push('\n');
      this.renderZenPrompt();
      this.updateZenStats();
      return;
    }

    if (code === 'Space' || key === ' ') {
      this.zenChars.push(' ');
      this.renderZenPrompt();
      this.updateZenStats();
      return;
    }

    if (key && key.length === 1) {
      this.zenChars.push(key);
      this.renderZenPrompt();
      this.updateZenStats();
    }
  }

  private renderZenPrompt(): void {
    const zenBox = document.getElementById('zen-prompt-display');
    if (!zenBox) return;
    if (zenBox instanceof HTMLTextAreaElement) {
      zenBox.value = this.zenChars.join('');
      zenBox.scrollTop = zenBox.scrollHeight;
      return;
    }

    if (this.zenChars.length === 0) {
      zenBox.innerHTML = `<span class="zen-placeholder" id="zen-placeholder">Start typing...</span><span class="zen-caret-cursor"></span>`;
      return;
    }

    const text = this.zenChars.slice(-1200).map(c => {
      if (c === '\n') return '<br>';
      if (c === ' ') return '&nbsp;';
      return this.escapeHtml(c);
    }).join('');

    zenBox.innerHTML = `<span class="zen-typed-stream">${text}</span><span class="zen-caret-cursor"></span>`;
    zenBox.scrollTop = zenBox.scrollHeight;
  }

  private updateZenStats(): void {
    const elapsedMinutes = Math.max(1 / 60, this.zenElapsedSeconds / 60);
    const totalChars = this.zenChars.length;
    const textJoined = this.zenChars.join('');
    const words = textJoined.trim().length > 0 ? textJoined.trim().split(/\s+/).length : 0;
    const wpm = Math.round((totalChars / 5) / elapsedMinutes);
    const cpm = Math.round(totalChars / elapsedMinutes);

    const setVal = (id: string, val: string | number) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };

    setVal('zen-metric-wpm', wpm);
    setVal('zen-metric-cpm', cpm);
    setVal('zen-metric-words', words);
    setVal('zen-metric-chars', totalChars);

    const mins = Math.floor(this.zenElapsedSeconds / 60);
    const secs = this.zenElapsedSeconds % 60;
    setVal('zen-metric-time', `${mins}:${secs < 10 ? '0' : ''}${secs}`);
  }

  private clearZenMode(): void {
    this.ascent?.reset(true);
    this.zenChars = [];
    this.zenStartTime = null;
    this.zenElapsedSeconds = 0;
    if (this.zenTimerInterval) {
      clearInterval(this.zenTimerInterval);
      this.zenTimerInterval = null;
    }
    this.renderZenPrompt();
    this.updateZenStats();
  }

  /**
   * Interactive Column Resizer Splitter (with requestAnimationFrame smooth throttling)
   */
  private bindColumnResizer(): void {
    const splitter = document.getElementById('col-resizer-bar');
    const container = document.getElementById('bottom-grid-section');
    if (!splitter || !container) return;

    const savedWidth = localStorage.getItem('keyloom_studio_col_width');
    if (savedWidth && window.innerWidth > 900) {
      container.style.gridTemplateColumns = `minmax(0, 1fr) 8px ${savedWidth}px`;
    }

    let isDragging = false;
    let resizeRafId: number | null = null;
    let pendingClientX: number = 0;

    const onMouseDown = (e: MouseEvent) => {
      if (window.innerWidth <= 900) return;
      isDragging = true;
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
      splitter.classList.add('is-resizing');

      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      pendingClientX = e.clientX;

      if (resizeRafId === null) {
        resizeRafId = requestAnimationFrame(() => {
          resizeRafId = null;
          const containerRect = container.getBoundingClientRect();
          const newSettingsWidth = Math.max(260, Math.min(500, containerRect.right - pendingClientX));
          container.style.gridTemplateColumns = `minmax(0, 1fr) 8px ${newSettingsWidth}px`;
          localStorage.setItem('keyloom_studio_col_width', String(newSettingsWidth));
          this.keyboard?.render();
        });
      }
    };

    const onMouseUp = () => {
      isDragging = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      splitter.classList.remove('is-resizing');
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      if (resizeRafId !== null) {
        cancelAnimationFrame(resizeRafId);
        resizeRafId = null;
      }
      this.keyboard?.render();
    };

    splitter.addEventListener('mousedown', onMouseDown);
  }

  /**
   * UI Controls & Modal Bindings
   */
  private bindUIControls(): void {
    const settings = document.getElementById('ascent-settings');
    if (settings) document.body.append(settings);
    document.getElementById('btn-settings')?.addEventListener('click', () => {
      settings?.classList.add('open');
      document.getElementById('btn-settings')?.setAttribute('aria-expanded', 'true');
      settings?.querySelector<HTMLButtonElement>('button')?.focus();
    });
    const volume = document.getElementById('ascent-volume') as HTMLInputElement | null;
    if (volume) {
      volume.value = String(this.audio.getSoundVolume());
      volume.addEventListener('input', () => {
        const value = Number(volume.value);
        this.audio.setSoundVolume(value); this.audio.setAmbientVolume(value);
        storage.update({ soundVolume: value, ambientVolume:value });
      });
    }
    const zenInput = document.getElementById('zen-prompt-display') as HTMLTextAreaElement | null;
    zenInput?.addEventListener('input', () => {
      if (!this.isZenModeActive) return;
      this.ascent?.activity();
      if (!this.zenStartTime) this.handleZenInput('', null);
      this.zenChars = Array.from(zenInput.value);
      this.updateZenStats();
    });
    zenInput?.addEventListener('keydown', (event) => {
      const scan = CODE_TO_KEY_INFO[event.code]?.scancode;
      if (scan && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) this.audio.playKeySound(scan);
    });
    // 1. Header controls
    document.getElementById('btn-toggle-theme')?.addEventListener('click', () => this.toggleTheme());
    document.getElementById('btn-enter-zen')?.addEventListener('click', () => this.enterZenMode());
    document.getElementById('btn-zen-toggle-theme')?.addEventListener('click', () => this.toggleTheme());
    document.getElementById('btn-zen-clear')?.addEventListener('click', () => this.clearZenMode());
    document.getElementById('btn-open-help')?.addEventListener('click', () => this.openHelpModal());

    // 2. Timer Mode selector pills (15s, 30s, 60s)
    document.querySelectorAll<HTMLButtonElement>('.timer-pill-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.timer-pill-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const seconds = parseInt(btn.getAttribute('data-time') || '30', 10);
        this.typing.setTimedDuration(seconds);
        this.buildTypingPromptDOM(true);
        this.updateBotRunner(this.typing.computeMetrics());
        this.closeAllModals();
        document.getElementById('story-input')?.focus({ preventScroll: true });
      });
    });

    // 3. Typing panel actions (Reset gives a fresh random prompt)
    document.getElementById('btn-restart-typing')?.addEventListener('click', () => {
      this.typing.nextRandomPrompt();
      this.buildTypingPromptDOM(true);
      this.updateBotRunner(this.typing.computeMetrics());
    });

    // 4. Randomize Button (Randomizes Switch Sound, Ambient Sound, Layout, Case finish)
    document.getElementById('btn-random-sound')?.addEventListener('click', () => {
      this.pickRandomCombo();
    });

    document.getElementById('btn-change-sound')?.addEventListener('click', () => {
      this.openSoundBrowser();
    });

    document.getElementById('btn-browse-ambient')?.addEventListener('click', () => {
      this.openAmbientModal();
    });

    // Ambient Toggle Play / Stop
    const toggleAmbientBtn = document.getElementById('btn-toggle-ambient');
    if (toggleAmbientBtn) {
      toggleAmbientBtn.addEventListener('click', () => {
        const isPlaying = this.audio.toggleAmbient();
        this.updateAmbientPlayButtonUI(isPlaying);
        this.updateAmbientDisplay(this.audio.getCurrentAmbientTrack());
        storage.update({ ambientPlaying: isPlaying, ambientTrackId:this.audio.getCurrentAmbientTrack()?.id });
      });
    }

    // 5. Single Master Volume Stepper with Smooth Drag Support
    this.bindMasterVolumeStepper();

    const muteBtn = document.getElementById('btn-toggle-mute');
    if (muteBtn) {
      muteBtn.addEventListener('click', () => {
        const isMuted = this.audio.toggleMute();
        this.updateMuteButtonUI(isMuted);
        storage.update({ soundMuted: isMuted });
      });
    }

    // Keyboard preset layout & case color
    const selectPreset = document.getElementById('select-preset') as HTMLSelectElement;
    if (selectPreset) {
      selectPreset.value = storage.getPreferences().keyboardPresetId || 'oblivion_fullsize';
      selectPreset.addEventListener('change', (e) => {
        const val = (e.target as HTMLSelectElement).value;
        this.keyboard?.setPreset(val);
        storage.update({ keyboardPresetId: val });
      });
    }

    const selectCaseColor = document.getElementById('select-case-color') as HTMLSelectElement;
    if (selectCaseColor) {
      selectCaseColor.value = storage.getPreferences().caseColorId || 'charcoal';
      selectCaseColor.addEventListener('change', (e) => {
        const val = (e.target as HTMLSelectElement).value;
        this.keyboard?.setCaseColor(val);
        storage.update({ caseColorId: val });
      });
    }

    // 6. Modal close triggers
    document.querySelectorAll('.modal-close-trigger').forEach(btn => {
      btn.addEventListener('click', () => this.closeAllModals());
    });

    document.querySelectorAll('.modal-overlay').forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          this.closeAllModals();
        }
      });
    });

    // Sound browser search & category filter tabs
    const soundSearch = document.getElementById('sound-search-input') as HTMLInputElement;
    if (soundSearch) {
      soundSearch.addEventListener('input', (e) => {
        this.soundSearchQuery = (e.target as HTMLInputElement).value.trim().toLowerCase();
        this.renderSoundBrowserList();
      });
    }

    document.querySelectorAll<HTMLButtonElement>('.library-filters button').forEach(button => {
      button.addEventListener('click', () => {
        const group = button.parentElement!;
        group.querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
        const category = button.dataset.category || 'All';
        if (group.id === 'sound-categories-tabs') {
          this.activeSoundCategory = category;
          this.renderSoundBrowserList();
        } else {
          this.activeAmbientCategory = category;
          this.renderAmbientList();
        }
      });
    });

    // Zen Mode Exit
    document.getElementById('btn-exit-zen')?.addEventListener('click', () => this.exitZenMode());

    // Results Modal: Try Again
    document.getElementById('btn-results-try-again')?.addEventListener('click', () => {
      this.closeAllModals();
      this.typing.reset();
      this.buildTypingPromptDOM(true);
      this.updateBotRunner(this.typing.computeMetrics());
    });
  }

  /**
   * Single Master Volume Stepper with requestAnimationFrame Throttled Dragging
   */
  private bindMasterVolumeStepper(): void {
    const track = document.getElementById('master-stepper-track');
    if (!track) return;

    let isDragging = false;
    let volumeRafId: number | null = null;
    let pendingClientX: number = 0;

    const applyVolumeCalculation = (clientX: number) => {
      const rect = track.getBoundingClientRect();
      const ratio = Math.max(0.08, Math.min(1.0, (clientX - rect.left) / rect.width));
      const step = Math.max(0.1, Math.min(1.0, Math.round(ratio * 10) / 10));
      this.updateMasterVolumeUI(step);
      this.audio.setSoundVolume(step);
      this.audio.setAmbientVolume(step);
      storage.update({ soundVolume: step, ambientVolume: step });
    };

    const scheduleVolumeUpdate = (clientX: number) => {
      pendingClientX = clientX;
      if (volumeRafId === null) {
        volumeRafId = requestAnimationFrame(() => {
          volumeRafId = null;
          applyVolumeCalculation(pendingClientX);
        });
      }
    };

    track.addEventListener('pointerdown', (e: PointerEvent) => {
      isDragging = true;
      track.setPointerCapture(e.pointerId);
      applyVolumeCalculation(e.clientX);
    });

    track.addEventListener('pointermove', (e: PointerEvent) => {
      if (!isDragging) return;
      scheduleVolumeUpdate(e.clientX);
    });

    const stopDragging = (e: PointerEvent) => {
      if (isDragging) {
        isDragging = false;
        try { track.releasePointerCapture(e.pointerId); } catch {}
        if (volumeRafId !== null) {
          cancelAnimationFrame(volumeRafId);
          volumeRafId = null;
        }
      }
    };

    track.addEventListener('pointerup', stopDragging);
    track.addEventListener('pointercancel', stopDragging);

    // Direct segment clicks
    track.querySelectorAll<HTMLElement>('.volume-segment').forEach(seg => {
      seg.addEventListener('click', () => {
        const level = parseFloat(seg.getAttribute('data-level') || '0.8');
        this.updateMasterVolumeUI(level);
        this.audio.setSoundVolume(level);
        this.audio.setAmbientVolume(level);
        storage.update({ soundVolume: level, ambientVolume: level });
      });
    });
  }

  private updateMasterVolumeUI(level: number): void {
    const track = document.getElementById('master-stepper-track');
    const pctEl = document.getElementById('master-volume-pct');
    
    if (pctEl) {
      pctEl.textContent = `${Math.round(level * 100)}%`;
    }

    if (track) {
      track.querySelectorAll<HTMLElement>('.volume-segment').forEach(seg => {
        const segLevel = parseFloat(seg.getAttribute('data-level') || '0');
        if (segLevel <= level + 0.01) {
          seg.classList.add('active');
        } else {
          seg.classList.remove('active');
        }
      });
    }
  }

  /**
   * Randomize ALL: Switch Sound, Ambient Track, Keyboard Layout & Case finish
   */
  public pickRandomCombo(): void {
    // 1. Random Switch Sound Pack
    const currentSoundId = this.audio.getCurrentSoundPack().id;
    const soundPool = SOUND_PACKS.filter(p => p.id !== currentSoundId);
    if (soundPool.length > 0) {
      const pickedSound = soundPool[Math.floor(Math.random() * soundPool.length)];
      this.selectSoundPack(pickedSound.id);
      this.audio.playSinglePreviewClick(pickedSound.id);
    }

    // 2. Random Ambient Track
    const currentAmbientId = this.audio.getCurrentAmbientTrack()?.id;
    const ambientPool = AMBIENT_TRACKS.filter(t => t.id !== currentAmbientId);
    if (ambientPool.length > 0) {
      const pickedAmbient = ambientPool[Math.floor(Math.random() * ambientPool.length)];
      const track = this.audio.setAmbientTrack(pickedAmbient.id);
      storage.update({ ambientTrackId: pickedAmbient.id });
      this.updateAmbientDisplay(track);
      if (this.audio.isAmbientActive()) {
        this.audio.playAmbient();
      }
    }

    // 3. Random Keyboard Layout Preset
    const currentPresetId = storage.getPreferences().keyboardPresetId || 'oblivion_fullsize';
    const presetPool = KEY_PRESETS.filter(p => p.id !== currentPresetId);
    if (presetPool.length > 0) {
      const pickedPreset = presetPool[Math.floor(Math.random() * presetPool.length)];
      this.keyboard?.setPreset(pickedPreset.id);
      storage.update({ keyboardPresetId: pickedPreset.id });
      const selectPreset = document.getElementById('select-preset') as HTMLSelectElement;
      if (selectPreset) selectPreset.value = pickedPreset.id;
    }

    // 4. Random Case Color finish
    const currentCaseId = storage.getPreferences().caseColorId || 'charcoal';
    const casePool = KEYBOARD_CASE_COLORS.filter(c => c.id !== currentCaseId);
    if (casePool.length > 0) {
      const pickedCase = casePool[Math.floor(Math.random() * casePool.length)];
      this.keyboard?.setCaseColor(pickedCase.id);
      storage.update({ caseColorId: pickedCase.id });
      const selectCase = document.getElementById('select-case-color') as HTMLSelectElement;
      if (selectCase) selectCase.value = pickedCase.id;
    }
  }

  private selectSoundPack(packId: string): void {
    const pack = this.audio.setSoundPack(packId);
    if (!pack) return;

    storage.update({ soundPackId: packId });
    storage.recordRecentSound(packId);
    this.updateSoundPackDisplay(pack);
  }

  private updateSoundPackDisplay(pack: SoundPack): void {
    const nameEl = document.getElementById('current-sound-name');
    const descEl = document.getElementById('current-sound-desc');

    if (nameEl) nameEl.textContent = pack.name;
    if (descEl) descEl.textContent = `${pack.category} • ${pack.audioCount} audio samples`;

    const modal = document.getElementById('sound-browser-modal');
    if (modal && modal.classList.contains('open')) {
      this.renderSoundBrowserList();
    }
  }

  /**
   * Studio Sound Browser Modal Rendering with Emojis
   */
  public openSoundBrowser(): void {
    const modal = document.getElementById('sound-browser-modal');
    if (modal) {
      modal.classList.add('open');
      const input = document.getElementById('sound-search-input') as HTMLInputElement;
      if (input) {
        input.value = '';
        this.soundSearchQuery = '';
        input.focus();
      }
      this.renderSoundBrowserList();
    }
  }

  private renderSoundBrowserList(): void {
    const listContainer = document.getElementById('sound-packs-list');
    if (!listContainer) return;

    const currentPackId = this.audio.getCurrentSoundPack().id;

    const filtered = SOUND_PACKS.filter(pack => {
      if (this.activeSoundCategory !== 'All' && pack.category !== this.activeSoundCategory) {
        return false;
      }

      if (this.soundSearchQuery) {
        const query = this.soundSearchQuery;
        const matchesName = pack.name.toLowerCase().includes(query);
        const matchesDesc = pack.description.toLowerCase().includes(query);
        const matchesTags = pack.tags.some(t => t.toLowerCase().includes(query));
        return matchesName || matchesDesc || matchesTags;
      }

      return true;
    });

    listContainer.innerHTML = filtered.map(pack => {
      const selected = pack.id === currentPackId;
      const name = this.escapeHtml(pack.name);
      return `<div class="library-row">
        <button class="audition" data-preview="${pack.id}" aria-label="Preview ${name}">▶</button>
        <button class="library-choice" data-pack-id="${pack.id}" aria-pressed="${selected}">
          <span class="library-name">${name}<small>${this.escapeHtml(pack.category)} · ${pack.audioCount} samples</small></span>
          <span class="library-action">${selected ? '✓ In use' : 'Use'}</span>
        </button></div>`;
    }).join('') || '<p class="library-empty">No sounds match this search.</p>';

    listContainer.querySelectorAll<HTMLButtonElement>('[data-preview]').forEach(button => {
      button.onclick = () => this.audio.playSinglePreviewClick(button.dataset.preview!);
    });
    listContainer.querySelectorAll<HTMLButtonElement>('[data-pack-id]').forEach(button => {
      button.onclick = () => {
        this.selectSoundPack(button.dataset.packId!);
        this.audio.playSinglePreviewClick(button.dataset.packId!);
        listContainer.querySelector<HTMLElement>('[aria-pressed=true]')?.focus({preventScroll:true});
      };
    });
  }

  public openAmbientModal(): void {
    const modal = document.getElementById('ambient-modal');
    if (modal) {
      modal.classList.add('open');
      this.renderAmbientList();
      modal.querySelector<HTMLElement>('[data-category][aria-pressed=true]')?.focus();
    }
  }

  public openHelpModal(): void {
    const modal = document.getElementById('help-modal');
    if (modal) modal.classList.add('open');
  }

  private renderAmbientList(): void {
    const listContainer = document.getElementById('ambient-tracks-list');
    if (!listContainer) return;

    const currentTrack = this.audio.getCurrentAmbientTrack();
    const isPlaying = this.audio.isAmbientActive();

    let filtered = AMBIENT_TRACKS;
    if (this.activeAmbientCategory !== 'All') {
      filtered = AMBIENT_TRACKS.filter(t => t.category === this.activeAmbientCategory);
    }

    listContainer.innerHTML = filtered.map(track => {
      const playing = currentTrack?.id === track.id && isPlaying;
      return `<div class="library-row">
        <button class="library-choice" data-track-id="${track.id}" aria-pressed="${playing}">
          <span class="library-name">${this.escapeHtml(track.name)}<small>${this.escapeHtml(track.description)}</small></span>
          <span class="library-action">${playing ? '■ Stop' : '▶ Play'}</span>
        </button></div>`;
    }).join('');

    listContainer.querySelectorAll<HTMLButtonElement>('[data-track-id]').forEach(button => {
      button.onclick = () => {
        const id = button.dataset.trackId!;
        const play = currentTrack?.id !== id || !isPlaying;
        const track = play ? this.audio.setAmbientTrack(id) : currentTrack;
        if (play) this.audio.playAmbient();
        else this.audio.stopAmbient();
        storage.update({ ambientTrackId: id, ambientPlaying: play });
        this.updateAmbientDisplay(track);
        this.updateAmbientPlayButtonUI(play);
        this.renderAmbientList();
        listContainer.querySelector<HTMLElement>(`[data-track-id="${CSS.escape(id)}"]`)?.focus({preventScroll:true});
      };
    });
  }

  private updateAmbientDisplay(track: AmbientTrack | null): void {
    const nameEl = document.getElementById('current-ambient-name');
    const descEl = document.getElementById('current-ambient-desc');
    const statusEl = document.getElementById('ambient-play-status');
    const emoji = track ? getAmbientEmoji(track.id, track.name) : '🎧';

    if (nameEl) nameEl.textContent = track ? track.name : 'Silence';
    if (descEl) descEl.textContent = track ? `${track.category} • Looping atmosphere` : 'Relaxing background atmosphere';
    if (statusEl) {
      statusEl.textContent = this.audio.isAmbientActive() && track ? `Playing: ${emoji} ${track.name}` : 'Currently Stopped';
    }
  }

  private updateMuteButtonUI(isMuted: boolean): void {
    const icon = document.getElementById('mute-btn-icon');
    if (icon) {
      if (isMuted) {
        icon.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>`;
      } else {
        icon.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>`;
      }
    }
  }

  private updateAmbientPlayButtonUI(isPlaying: boolean): void {
    const content = document.getElementById('ambient-btn-content');
    const statusEl = document.getElementById('ambient-play-status');
    const track = this.audio.getCurrentAmbientTrack();
    const emoji = track ? getAmbientEmoji(track.id, track.name) : '🎧';

    if (content) {
      if (isPlaying) {
        content.innerHTML = `<svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="5" width="14" height="14" rx="2"></rect></svg><span>Stop</span>`;
        content.classList.add('is-playing');
      } else {
        content.innerHTML = `<svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg><span>Play</span>`;
        content.classList.remove('is-playing');
      }
    }

    if (statusEl) {
      statusEl.textContent = isPlaying && track ? `Playing: ${emoji} ${track.name}` : 'Currently Stopped';
    }
  }

  /**
   * Surgical Typing DOM Architecture:
   * Build prompt elements once into memory; on keystrokes mutate only the target indices.
   * Eliminates hundreds of DOM node destructions per minute.
   */
  private buildTypingPromptDOM(forceRebuild: boolean = false): void {
    const promptDisplay = document.getElementById('typing-prompt-display');
    if (!promptDisplay) return;

    const prompt = this.typing.getCurrentPrompt();
    if (!forceRebuild && this.lastRenderedPromptId === prompt.id && this.promptCharSpans.length === prompt.text.length) {
      this.updateTypingDOMSurgically();
      return;
    }

    promptDisplay.innerHTML = '';
    this.promptCharSpans = [];

    const fragment = document.createDocumentFragment();

    for (let i = 0; i < prompt.text.length; i++) {
      const char = prompt.text[i];
      const span = document.createElement('span');
      span.className = 'prompt-char' + (char === ' ' ? ' char-space' : '');

      span.innerHTML = char === ' ' ? '&nbsp;' : this.escapeHtml(char);
      fragment.appendChild(span);
      this.promptCharSpans.push(span);
    }

    promptDisplay.appendChild(fragment);
    this.lastRenderedPromptId = prompt.id;
    this.lastActiveCharIndex = 0;
    this.updateTypingDOMSurgically();
  }

  /**
   * Surgical sub-millisecond class update on keystroke
   */
  private updateTypingDOMSurgically(): void {
    if (this.promptCharSpans.length === 0) {
      this.buildTypingPromptDOM(true);
      return;
    }

    const currentIdx = this.typing.getCurrentIndex();
    const charStatuses = this.typing.getCharStatusList();
    if (charStatuses.length !== this.promptCharSpans.length) {
      this.buildTypingPromptDOM(true);
      return;
    }

    const hintEl = document.getElementById('typing-status-hint');
    if (hintEl) {
      if (currentIdx > 0) {
        hintEl.classList.add('is-typing');
      } else {
        hintEl.classList.remove('is-typing');
      }
    }

    // Only update the indices between the previous position and current position
    const startIdx = Math.min(this.lastActiveCharIndex, currentIdx);
    const endIdx = Math.max(this.lastActiveCharIndex, currentIdx);

    for (let i = startIdx; i <= endIdx; i++) {
      const span = this.promptCharSpans[i];
      if (!span) continue;

      const status = charStatuses[i];
      const expected = this.typing.getCurrentPrompt().text[i];
      const displayed = status === 'incorrect' ? this.typing.getTypedCharacter(i) : expected;
      span.textContent = displayed === ' ' ? '\u00a0' : displayed ?? expected;
      span.classList.remove('char-current', 'char-correct', 'char-incorrect');

      if (i === currentIdx) {
        span.classList.add('char-current');
      } else if (status === 'correct') {
        span.classList.add('char-correct');
      } else if (status === 'incorrect') {
        span.classList.add('char-incorrect');
      }
    }

    this.lastActiveCharIndex = currentIdx;
    const display = document.getElementById('typing-prompt-display');
    const active = this.promptCharSpans[currentIdx];
    if (display && active) {
      const offset = active.getBoundingClientRect().left - display.getBoundingClientRect().left + display.scrollLeft;
      display.scrollLeft = Math.max(0, offset - display.clientWidth * 0.35);
    }
  }

  /**
   * Update Pixel Creature Runner Position & Animation (Mascot in #D71921)
   */
  private updateBotRunner(metrics: TypingMetrics): void {
    const progressEl = document.getElementById('bot-runner-progress');
    const runnerEl = document.getElementById('pixel-bot-runner');
    const countdownEl = document.getElementById('timer-countdown-badge');

    const sessionLabel = document.getElementById('session-choice');
    if (sessionLabel) sessionLabel.textContent = this.typing.getTimedDuration() ? `${this.typing.getTimedDuration()} seconds` : 'Full story';
    if (countdownEl) {
      countdownEl.textContent = this.typing.getTimedDuration() > 0 ? `${metrics.timeLeft}s` : `Full story · ${metrics.progressPercent}%`;
    }

    if (progressEl) {
      progressEl.style.width = `${metrics.progressPercent}%`;
    }

    if (runnerEl) {
      runnerEl.style.left = `calc(${metrics.progressPercent}% - 13px)`;
      if (metrics.totalKeystrokes > 0 && metrics.progressPercent < 100) {
        runnerEl.classList.add('is-running');
      } else {
        runnerEl.classList.remove('is-running');
      }
    }
  }

  /**
   * Zen Mode Handling
   */
  public enterZenMode(): void {
    this.closeAllModals();
    this.isZenModeActive = true;
    document.body.classList.add("zen-active");
    if (this.resultsDelay !== null) { clearTimeout(this.resultsDelay); this.resultsDelay = null; }
    this.typing.reset();
    const stage = document.getElementById('sisyphus-stage');
    if (stage) document.getElementById('zen-ascent-mount')?.append(stage);
    const zenEl = document.getElementById('zen-mode-overlay');
    if (zenEl) {
      zenEl.classList.add('active');
      this.clearZenMode();
      document.getElementById('zen-prompt-display')?.focus();
    }
  }

  public exitZenMode(): void {
    this.isZenModeActive = false;
    document.body.classList.remove("zen-active");
    if (this.zenTimerInterval !== null) { clearInterval(this.zenTimerInterval); this.zenTimerInterval = null; }
    this.ascent?.reset(this.typing.getTimedDuration() === 0);
    const stage = document.getElementById('sisyphus-stage');
    if (stage) document.getElementById('main-ascent-mount')?.append(stage);
    const zenEl = document.getElementById('zen-mode-overlay');
    if (zenEl) {
      zenEl.classList.remove('active');
      document.getElementById('btn-enter-zen')?.focus({ preventScroll: true });
    }
  }

  private showResultsModal(session: StoredSession): void {
    document.getElementById('results-wpm')!.textContent = String(session.wpm);
    document.getElementById('results-accuracy')!.textContent = `${session.accuracy}%`;
    document.getElementById('results-modal')?.classList.add('open');
    document.getElementById('btn-results-try-again')?.focus();
  }

  public closeAllModals(): void {
    document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('open'));
    document.getElementById('btn-settings')?.setAttribute('aria-expanded', 'false');
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}

// Auto-boot in browser
if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => {
    (window as any).__keyloomApp = new KeyloomApp();
  });
}
