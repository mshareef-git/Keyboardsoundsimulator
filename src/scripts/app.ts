// Master application coordinator for Keyloom
// Features sub-millisecond surgical DOM typing updates, requestAnimationFrame throttled dragging, zero-latency Web Audio buffers, and mobile responsiveness.

import { storage, type StoredSession } from './storage';
import { AudioEngine } from './audio';
import { KeyboardRenderer } from './keyboard';
import { TypingEngine, type TypingMetrics } from './typing';
import { EventInspector } from './inspector';
import { SOUND_PACKS, type SoundPack } from '../data/sound-packs.generated';
import { AMBIENT_TRACKS, type AmbientTrack } from '../data/ambient-tracks';
import { KEY_PRESETS, KEYBOARD_CASE_COLORS } from '../data/keyboards';
import { getSoundEmoji, getAmbientEmoji } from '../data/sound-emojis';

export class KeyloomApp {
  private audio: AudioEngine;
  private keyboard: KeyboardRenderer;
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
    const prefs = storage.getPreferences();

    // 1. Theme initialization
    this.applyTheme(prefs.themeMode || 'dark');

    // 2. High-Performance Audio Engine initialization
    this.audio = new AudioEngine(prefs.soundPackId);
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

    // 3. Tactile Keyboard Stage initialization
    const kbContainer = document.getElementById('keyboard-container');
    if (!kbContainer) {
      console.error('Keyboard container (#keyboard-container) not found in DOM.');
      return;
    }

    this.keyboard = new KeyboardRenderer(kbContainer);
    this.keyboard.setPreset(prefs.keyboardPresetId || 'oblivion_fullsize');
    this.keyboard.setCaseColor(prefs.caseColorId || 'charcoal');

    // 4. Typing Engine & Telemetry Inspector
    this.typing = new TypingEngine();
    this.inspector = new EventInspector();

    // 5. Virtual Keyboard -> Sound & Typing bindings
    this.keyboard.setOnKeyPress((code, scancode, char) => {
      this.audio.playKeySound(scancode);
      if (this.isZenModeActive) {
        this.handleZenInput(code, char);
      } else if (char) {
        if (code === 'Backspace') {
          this.typing.handleInput('', true);
        } else if (code === 'Space') {
          this.typing.handleInput(' ');
        } else if (char.length === 1) {
          this.typing.handleInput(char);
        }
      }
    });

    this.typing.setOnMetricsUpdate((metrics) => {
      this.updateTypingDOMSurgically();
      this.updateBotRunner(metrics);
    });

    this.typing.setOnSessionComplete((session, isNewBest, prevSession, detailedMetrics) => {
      this.showResultsModal(session, isNewBest, prevSession, detailedMetrics);
    });

    // 6. Bind hardware listeners, controls, and splitter
    this.bindHardwareKeyboard();
    this.bindUIControls();
    this.bindColumnResizer();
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
  private bindHardwareKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      const scancode = this.keyboard.getScancodeForCode(code);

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

      // Tab key shortcut: Reset test or clear zen
      if (code === 'Tab') {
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

      // Ignore browser shortcuts with modifiers
      if (e.ctrlKey || e.altKey || e.metaKey) {
        if (code !== 'Space' && code !== 'Backspace') {
          this.keyboard.setKeyPressed(code, true);
          if (scancode) this.audio.playKeySound(scancode);
          return;
        }
      }

      // Trigger visual key depression & mechanical sound
      if (scancode) {
        this.keyboard.setKeyPressed(code, true);
        if (!e.repeat) {
          this.audio.playKeySound(scancode);
        }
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
          this.typing.handleInput('', true);
        } else if (code === 'Space') {
          e.preventDefault();
          this.typing.handleInput(' ');
        } else if (e.key && e.key.length === 1) {
          this.typing.handleInput(e.key);
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keyboard.setKeyPressed(e.code, false);
    });

    window.addEventListener('blur', () => {
      this.keyboard.clearAllPressed();
    });
  }

  /**
   * Freeform Centered Zen Mode Input Handler
   */
  private handleZenInput(code: string, key: string | null): void {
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

    if (this.zenChars.length === 0) {
      zenBox.innerHTML = `<span class="zen-placeholder" id="zen-placeholder">Start typing...</span><span class="zen-caret-cursor"></span>`;
      return;
    }

    const text = this.zenChars.map(c => {
      if (c === '\n') return '<br>';
      if (c === ' ') return '&nbsp;';
      return this.escapeHtml(c);
    }).join('');

    zenBox.innerHTML = `<span class="zen-typed-stream">${text}</span><span class="zen-caret-cursor"></span>`;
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
          this.keyboard.render();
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
      this.keyboard.render();
    };

    splitter.addEventListener('mousedown', onMouseDown);
  }

  /**
   * UI Controls & Modal Bindings
   */
  private bindUIControls(): void {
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
        storage.update({ ambientPlaying: isPlaying });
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
        this.keyboard.setPreset(val);
        storage.update({ keyboardPresetId: val });
      });
    }

    const selectCaseColor = document.getElementById('select-case-color') as HTMLSelectElement;
    if (selectCaseColor) {
      selectCaseColor.value = storage.getPreferences().caseColorId || 'charcoal';
      selectCaseColor.addEventListener('change', (e) => {
        const val = (e.target as HTMLSelectElement).value;
        this.keyboard.setCaseColor(val);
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

    const soundTabsContainer = document.getElementById('sound-categories-tabs');
    if (soundTabsContainer) {
      soundTabsContainer.querySelectorAll('.modal-tab-btn').forEach(tab => {
        tab.addEventListener('click', () => {
          soundTabsContainer.querySelectorAll('.modal-tab-btn').forEach(t => {
            t.classList.remove('active');
            t.setAttribute('aria-selected', 'false');
          });
          tab.classList.add('active');
          tab.setAttribute('aria-selected', 'true');
          this.activeSoundCategory = tab.getAttribute('data-category') || 'All';
          this.renderSoundBrowserList();
        });
      });
    }

    // Ambient category tabs
    const ambientTabsContainer = document.getElementById('ambient-categories-tabs');
    if (ambientTabsContainer) {
      ambientTabsContainer.querySelectorAll('.modal-tab-btn').forEach(tab => {
        tab.addEventListener('click', () => {
          ambientTabsContainer.querySelectorAll('.modal-tab-btn').forEach(t => {
            t.classList.remove('active');
            t.setAttribute('aria-selected', 'false');
          });
          tab.classList.add('active');
          tab.setAttribute('aria-selected', 'true');
          this.activeAmbientCategory = tab.getAttribute('data-category') || 'All';
          this.renderAmbientList();
        });
      });
    }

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
      this.keyboard.setPreset(pickedPreset.id);
      storage.update({ keyboardPresetId: pickedPreset.id });
      const selectPreset = document.getElementById('select-preset') as HTMLSelectElement;
      if (selectPreset) selectPreset.value = pickedPreset.id;
    }

    // 4. Random Case Color finish
    const currentCaseId = storage.getPreferences().caseColorId || 'charcoal';
    const casePool = KEYBOARD_CASE_COLORS.filter(c => c.id !== currentCaseId);
    if (casePool.length > 0) {
      const pickedCase = casePool[Math.floor(Math.random() * casePool.length)];
      this.keyboard.setCaseColor(pickedCase.id);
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
    const emoji = getSoundEmoji(pack.id, pack.name);

    if (nameEl) nameEl.textContent = `${emoji} ${pack.name}`;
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
      this.renderSoundBrowserList();
      const input = document.getElementById('sound-search-input') as HTMLInputElement;
      if (input) {
        input.value = '';
        this.soundSearchQuery = '';
        input.focus();
      }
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

    if (filtered.length === 0) {
      listContainer.innerHTML = `
        <div class="empty-search-state" style="padding: 32px; text-align: center; color: var(--text-muted); grid-column: 1 / -1;">
          No switches found matching "${this.escapeHtml(this.soundSearchQuery)}".
        </div>
      `;
      return;
    }

    listContainer.innerHTML = filtered.map(pack => {
      const isSelected = pack.id === currentPackId;
      const emoji = getSoundEmoji(pack.id, pack.name);
      const bars = [8, 14, 20, 11, 16, 24, 18, 12, 22, 15, 9, 17];

      return `
        <div class="studio-card ${isSelected ? 'is-selected' : ''}" data-pack-id="${pack.id}" role="button" tabindex="0">
          <div class="studio-card-header">
            <div class="studio-add-badge ${isSelected ? 'active' : ''}">
              ${isSelected 
                ? `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>` 
                : `<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>`}
            </div>
            <span class="studio-card-cat">${this.escapeHtml(pack.category)}</span>
          </div>

          <div class="studio-card-info">
            <h4 class="studio-card-name">${emoji} ${this.escapeHtml(pack.name)}</h4>
            <p class="studio-card-tags">${this.escapeHtml(pack.tags.slice(0, 2).join(' • ') || pack.category)}</p>
          </div>

          <div class="studio-waveform-wrap ${isSelected ? 'active' : ''}">
            ${bars.map(h => `<div class="wave-bar" style="height: ${h}px;"></div>`).join('')}
          </div>
        </div>
      `;
    }).join('');

    listContainer.querySelectorAll<HTMLElement>('.studio-card').forEach(item => {
      item.addEventListener('click', () => {
        const packId = item.getAttribute('data-pack-id');
        if (packId) {
          this.audio.playSinglePreviewClick(packId);
          this.selectSoundPack(packId);
          this.renderSoundBrowserList();
        }
      });
    });
  }

  /**
   * Ambient Soundscape Modal Rendering with Emojis
   */
  public openAmbientModal(): void {
    const modal = document.getElementById('ambient-modal');
    if (modal) {
      modal.classList.add('open');
      this.renderAmbientList();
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

    const bars = [10, 16, 22, 14, 18, 26, 20, 15, 24, 17, 11, 19];

    listContainer.innerHTML = filtered.map(track => {
      const isSelected = currentTrack?.id === track.id;
      const emoji = getAmbientEmoji(track.id, track.name);

      return `
        <div class="studio-card ambient-card ${isSelected ? 'is-selected' : ''}" data-track-id="${track.id}" role="button" tabindex="0">
          <div class="studio-card-header">
            <div class="studio-add-badge ${isSelected ? 'active' : ''}">
              ${isSelected 
                ? `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>` 
                : `<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>`}
            </div>
            <span class="studio-card-cat">${this.escapeHtml(track.category)}</span>
          </div>

          <div class="studio-card-info">
            <h4 class="studio-card-name">${emoji} ${this.escapeHtml(track.name)}</h4>
            <p class="studio-card-tags">${this.escapeHtml(track.description)}</p>
          </div>

          <div class="studio-waveform-wrap ${isSelected && isPlaying ? 'active running' : ''}">
            ${bars.map(h => `<div class="wave-bar" style="height: ${h}px;"></div>`).join('')}
          </div>
        </div>
      `;
    }).join('');

    listContainer.querySelectorAll<HTMLElement>('.ambient-card').forEach(item => {
      item.addEventListener('click', () => {
        const trackId = item.getAttribute('data-track-id');
        if (trackId) {
          const track = this.audio.setAmbientTrack(trackId);
          this.audio.playAmbient();
          storage.update({ ambientTrackId: trackId, ambientPlaying: true });
          this.updateAmbientDisplay(track);
          this.updateAmbientPlayButtonUI(true);
          this.renderAmbientList();
        }
      });
    });
  }

  private updateAmbientDisplay(track: AmbientTrack | null): void {
    const nameEl = document.getElementById('current-ambient-name');
    const descEl = document.getElementById('current-ambient-desc');
    const statusEl = document.getElementById('ambient-play-status');
    const emoji = track ? getAmbientEmoji(track.id, track.name) : '🎧';

    if (nameEl) nameEl.textContent = track ? `${emoji} ${track.name}` : '🎧 No ambient sound';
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
      if (i === 0) span.classList.add('char-current');
      span.innerHTML = char === ' ' ? '&nbsp;' : this.escapeHtml(char);
      fragment.appendChild(span);
      this.promptCharSpans.push(span);
    }

    promptDisplay.appendChild(fragment);
    this.lastRenderedPromptId = prompt.id;
    this.lastActiveCharIndex = 0;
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
  }

  /**
   * Update Pixel Creature Runner Position & Animation (Mascot in #D71921)
   */
  private updateBotRunner(metrics: TypingMetrics): void {
    const progressEl = document.getElementById('bot-runner-progress');
    const runnerEl = document.getElementById('pixel-bot-runner');
    const countdownEl = document.getElementById('timer-countdown-badge');

    if (countdownEl) {
      countdownEl.textContent = `${metrics.timeLeft}s`;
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
    this.isZenModeActive = true;
    const zenEl = document.getElementById('zen-mode-overlay');
    if (zenEl) {
      zenEl.classList.add('active');
      this.clearZenMode();
    }
  }

  public exitZenMode(): void {
    this.isZenModeActive = false;
    const zenEl = document.getElementById('zen-mode-overlay');
    if (zenEl) {
      zenEl.classList.remove('active');
    }
  }

  /**
   * Detailed Session Scorecard Modal with 3 Data Visualizations
   */
  private showResultsModal(
    session: StoredSession, 
    isNewBest: boolean, 
    prevSession: StoredSession | null,
    detailedMetrics: TypingMetrics
  ): void {
    const modal = document.getElementById('results-modal');
    if (!modal) return;

    const setVal = (id: string, val: string | number) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };

    setVal('results-wpm', session.wpm);
    setVal('results-cpm', `${session.cpm} CPM (${detailedMetrics.rawWpm} Raw WPM)`);
    setVal('results-accuracy', `${session.accuracy}%`);
    setVal('results-accuracy-sub', `${session.errors} error${session.errors === 1 ? '' : 's'} across ${session.totalKeystrokes} chars`);
    setVal('results-duration', `${session.durationSeconds}s`);
    setVal('results-total-keys', `${detailedMetrics.correctChars} correct keystrokes`);

    const diffEl = document.getElementById('results-diff-text');
    if (diffEl) {
      if (prevSession) {
        const diff = session.wpm - prevSession.wpm;
        const sign = diff >= 0 ? '+' : '';
        diffEl.textContent = `${sign}${diff} WPM vs previous run (${prevSession.wpm} WPM)`;
      } else {
        diffEl.textContent = isNewBest ? 'Personal Best Established!' : 'Test session completed!';
      }
    }

    this.renderWpmChart(detailedMetrics);

    const accBar = document.getElementById('results-acc-bar');
    if (accBar) {
      accBar.style.width = `${session.accuracy}%`;
    }

    const mistypesWrap = document.getElementById('results-mistypes-wrap');
    if (mistypesWrap) {
      const keys = Object.entries(detailedMetrics.mistypedChars);
      if (keys.length === 0) {
        mistypesWrap.innerHTML = `<span class="mistype-chip clean">Zero mistyped keys! Immaculate precision.</span>`;
      } else {
        keys.sort((a, b) => b[1] - a[1]);
        mistypesWrap.innerHTML = keys.slice(0, 5).map(([key, count]) => `
          <span class="mistype-chip error"><kbd>${this.escapeHtml(key)}</kbd> ${count} error${count > 1 ? 's' : ''}</span>
        `).join('');
      }
    }

    setVal('results-consistency', `${detailedMetrics.consistencyScore}%`);
    setVal('results-raw-ratio', `Raw: ${detailedMetrics.rawWpm} WPM • Net: ${session.wpm} WPM`);
    setVal('results-peak-wpm', `Peak: ${detailedMetrics.peakWpm} WPM`);

    let tierTitle = 'Steady Typist';
    let tierDesc = 'Good foundation. Focus on smooth rhythmic typing.';

    if (session.wpm >= 90 && session.accuracy >= 97) {
      tierTitle = 'Grandmaster Typist';
      tierDesc = 'Godlike typing velocity paired with immaculate mechanical precision!';
    } else if (session.wpm >= 75 && session.accuracy >= 95) {
      tierTitle = 'Master Typist';
      tierDesc = 'Blazing speed and excellent control over complex words.';
    } else if (session.wpm >= 55 && session.accuracy >= 92) {
      tierTitle = 'Pro Typist';
      tierDesc = 'Great typing cadence and consistent flow.';
    } else if (session.wpm >= 35) {
      tierTitle = 'Adept Typist';
      tierDesc = 'Solid pace with room to push speed through muscle memory.';
    }

    setVal('tier-title', tierTitle);
    setVal('tier-desc', tierDesc);

    modal.classList.add('open');
  }

  /**
   * SVG Speed Progression Curve Visualizer
   */
  private renderWpmChart(metrics: TypingMetrics): void {
    const areaPath = document.getElementById('chart-area-path');
    const linePath = document.getElementById('chart-line-path');
    if (!areaPath || !linePath) return;

    const history = metrics.wpmHistory.length > 0
      ? metrics.wpmHistory
      : [{ time: 0, wpm: 0, rawWpm: 0, accuracy: 100 }, { time: metrics.elapsedSeconds, wpm: metrics.wpm, rawWpm: metrics.rawWpm, accuracy: metrics.accuracy }];

    const maxWpm = Math.max(metrics.peakWpm, 40);
    const duration = Math.max(metrics.elapsedSeconds, 1);

    const width = 400;
    const height = 100;
    const padding = 8;

    const points = history.map((pt) => {
      const x = Math.min(width, (pt.time / duration) * width);
      const y = height - padding - ((pt.wpm / maxWpm) * (height - padding * 2));
      return { x, y: Math.max(padding, Math.min(height - padding, y)) };
    });

    if (points.length === 1) {
      points.unshift({ x: 0, y: height - padding });
    }

    let lineD = `M${points[0].x},${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      const p0 = points[i - 1];
      const p1 = points[i];
      const cx = (p0.x + p1.x) / 2;
      lineD += ` C${cx},${p0.y} ${cx},${p1.y} ${p1.x},${p1.y}`;
    }

    const areaD = `${lineD} L${points[points.length - 1].x},${height} L${points[0].x},${height} Z`;

    linePath.setAttribute('d', lineD);
    areaPath.setAttribute('d', areaD);
  }

  public closeAllModals(): void {
    document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('open'));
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
