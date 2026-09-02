// Sub-millisecond Web Audio Engine for Keyboard Sounds & Looping Ambient Soundscapes
// Features zero-latency Web Audio API pre-decoding, LRU pack buffer cache, and memory management.

import { SOUND_PACKS, type SoundPack } from '../data/sound-packs.generated';
import { AMBIENT_TRACKS, type AmbientTrack } from '../data/ambient-tracks';

export class AudioEngine {
  private currentPack: SoundPack;
  private soundVolume: number = 0.8;
  private isMuted: boolean = false;

  // Web Audio API context & fast buffer caching
  private audioCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bufferCache: Map<string, AudioBuffer> = new Map(); // url -> AudioBuffer
  private lruPacks: Map<string, Map<string, AudioBuffer>> = new Map(); // packId -> bufferMap
  private readonly MAX_LRU_PACKS = 5;
  private isPreloadingPack: boolean = false;

  // Polyphonic fallback pool
  private audioPool: HTMLAudioElement[] = [];
  private poolIndex: number = 0;
  private readonly POOL_SIZE = 16;

  // Ambient audio track player (continuous looping background atmosphere)
  private ambientAudio: HTMLAudioElement | null = null;
  private currentAmbientTrack: AmbientTrack | null = null;
  private ambientVolume: number = 0.5;
  private isAmbientPlaying: boolean = false;

  constructor(initialPackId?: string) {
    const pack = SOUND_PACKS.find(p => p.id === initialPackId) || SOUND_PACKS[0];
    this.currentPack = pack;

    if (typeof window !== 'undefined') {
      // 1. Eagerly prepare AudioContext upfront so audio graph is ready
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        try {
          this.audioCtx = new AudioContextClass();
          this.masterGain = this.audioCtx.createGain();
          this.masterGain.gain.value = this.isMuted ? 0 : this.soundVolume;
          this.masterGain.connect(this.audioCtx.destination);
        } catch {
          // AudioContext initialization blocked or unavailable
        }
      }

      // 2. Pre-create HTMLAudio fallback pool
      for (let i = 0; i < this.POOL_SIZE; i++) {
        const audio = new Audio();
        audio.preload = 'auto';
        this.audioPool.push(audio);
      }

      // 3. User interaction unlock listener (passive, non-blocking)
      const unlockAudio = () => {
        if (this.audioCtx && this.audioCtx.state === 'suspended') {
          this.audioCtx.resume();
        }
      };
      ['pointerdown', 'touchstart', 'keydown', 'click'].forEach(evt => {
        window.addEventListener(evt, unlockAudio, { passive: true });
      });

      // 4. Eagerly preload active pack sounds into memory immediately
      this.preloadCurrentPackBuffers();
    }
  }

  /**
   * Preload and decode switch audio files into Web Audio buffers
   */
  private async preloadCurrentPackBuffers(): Promise<void> {
    if (!this.audioCtx || this.isPreloadingPack) return;

    const packId = this.currentPack.id;

    // Check if pack was already cached in LRU
    if (this.lruPacks.has(packId)) {
      const cachedMap = this.lruPacks.get(packId)!;
      cachedMap.forEach((buf, url) => this.bufferCache.set(url, buf));
      return;
    }

    this.isPreloadingPack = true;
    const packBuffers = new Map<string, AudioBuffer>();

    try {
      const priorityUrls = new Set<string>();
      // 1. High-priority scancodes: Space (57), Enter (28), Backspace (14), Alpha keys (30, 31, 32, etc.)
      const highPriorityKeys = ['57', '28', '14', '30', '31', '32', '33', '34', '35', '36', '37', '38', '16', '17', '18', '19', '20'];
      highPriorityKeys.forEach(k => {
        const url = this.currentPack.defines[k];
        if (url) priorityUrls.add(url);
      });

      // 2. Add remaining defines
      Object.values(this.currentPack.defines).forEach(url => {
        if (url) priorityUrls.add(url);
      });

      // 3. Add generic sample URLs
      this.currentPack.soundUrls.slice(0, 16).forEach(url => {
        if (url) priorityUrls.add(url);
      });

      // Concurrency-controlled decoding queue (6 parallel decodes)
      const urlList = Array.from(priorityUrls);
      const BATCH_SIZE = 6;

      for (let i = 0; i < urlList.length; i += BATCH_SIZE) {
        const batch = urlList.slice(i, i + BATCH_SIZE);
        await Promise.all(
          batch.map(async (url) => {
            if (this.bufferCache.has(url)) {
              packBuffers.set(url, this.bufferCache.get(url)!);
              return;
            }
            try {
              const res = await fetch(url, { cache: 'force-cache' });
              if (!res.ok) return;
              const arrayBuffer = await res.arrayBuffer();
              if (this.audioCtx) {
                const decoded = await this.audioCtx.decodeAudioData(arrayBuffer);
                this.bufferCache.set(url, decoded);
                packBuffers.set(url, decoded);
              }
            } catch {
              // Ignore decoding errors
            }
          })
        );
      }

      // Save to LRU pack cache
      if (this.lruPacks.size >= this.MAX_LRU_PACKS) {
        const oldestKey = this.lruPacks.keys().next().value;
        if (oldestKey) this.lruPacks.delete(oldestKey);
      }
      this.lruPacks.set(packId, packBuffers);
    } finally {
      this.isPreloadingPack = false;
    }
  }

  public setSoundPack(packId: string): SoundPack | null {
    const found = SOUND_PACKS.find(p => p.id === packId);
    if (found) {
      this.currentPack = found;
      this.preloadCurrentPackBuffers();
      return found;
    }
    return null;
  }

  public getCurrentSoundPack(): SoundPack {
    return this.currentPack;
  }

  public setSoundVolume(volume: number): void {
    this.soundVolume = Math.max(0, Math.min(1, volume));
    if (this.masterGain && this.audioCtx) {
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.soundVolume, this.audioCtx.currentTime);
    }
  }

  public getSoundVolume(): number {
    return this.soundVolume;
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.masterGain && this.audioCtx) {
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.soundVolume, this.audioCtx.currentTime);
    }
    if (this.ambientAudio) {
      this.ambientAudio.volume = this.isMuted ? 0 : this.ambientVolume;
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.isMuted);
    return this.isMuted;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  /**
   * Play strictly one click sound for switch preview
   */
  public playSinglePreviewClick(packId: string): void {
    if (this.isMuted || this.soundVolume <= 0) return;

    const pack = SOUND_PACKS.find(p => p.id === packId);
    if (!pack) return;

    const sampleUrl = pack.defines['30'] || pack.defines['57'] || pack.defines['28'] || pack.soundUrls[0] || pack.previewUrl;
    if (!sampleUrl) return;

    if (this.audioCtx && this.masterGain) {
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }
      const buffer = this.bufferCache.get(sampleUrl);
      if (buffer) {
        try {
          const source = this.audioCtx.createBufferSource();
          source.buffer = buffer;
          source.connect(this.masterGain);
          source.onended = () => {
            try { source.disconnect(); } catch {}
          };
          source.start(0);
          return;
        } catch {
          // Fall through
        }
      }
    }

    // Fallback path
    try {
      const audio = new Audio(sampleUrl);
      audio.volume = this.isMuted ? 0 : this.soundVolume;
      audio.currentTime = 0;
      audio.play().catch(() => {});
    } catch {
      // Ignore
    }
  }

  /**
   * Zero-latency playback of key sounds via Web Audio API or fallback pool
   */
  public playKeySound(scancode: string): void {
    if (this.isMuted || this.soundVolume <= 0 || !this.currentPack) return;

    let soundUrl = this.currentPack.defines[scancode];
    if (!soundUrl) {
      if (scancode === '57' && this.currentPack.defines['57']) {
        soundUrl = this.currentPack.defines['57'];
      } else if (scancode === '28' && this.currentPack.defines['28']) {
        soundUrl = this.currentPack.defines['28'];
      } else if (scancode === '14' && this.currentPack.defines['14']) {
        soundUrl = this.currentPack.defines['14'];
      } else if (this.currentPack.soundUrls.length > 0) {
        const sum = scancode.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
        const idx = sum % this.currentPack.soundUrls.length;
        soundUrl = this.currentPack.soundUrls[idx];
      }
    }

    if (!soundUrl) return;

    // Fast path: Web Audio API AudioBuffer (<2ms latency)
    if (this.audioCtx && this.masterGain) {
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }
      const buffer = this.bufferCache.get(soundUrl);
      if (buffer) {
        try {
          const source = this.audioCtx.createBufferSource();
          source.buffer = buffer;
          source.connect(this.masterGain);
          source.onended = () => {
            try { source.disconnect(); } catch {}
          };
          source.start(0);
          return;
        } catch {
          // Fall through to fallback
        }
      }
    }

    // Fallback path: Polyphonic Audio pool
    if (this.audioPool.length > 0) {
      try {
        const audio = this.audioPool[this.poolIndex];
        this.poolIndex = (this.poolIndex + 1) % this.POOL_SIZE;
        audio.src = soundUrl;
        audio.volume = this.soundVolume;
        audio.currentTime = 0;
        const p = audio.play();
        if (p) p.catch(() => {});
      } catch {
        // Ignore playback error
      }
    }
  }

  /**
   * Ambient Audio Track Management (Seamless Background Looping)
   */
  public setAmbientTrack(trackId: string | null): AmbientTrack | null {
    if (!trackId) {
      this.stopAmbient();
      this.currentAmbientTrack = null;
      return null;
    }

    const track = AMBIENT_TRACKS.find(t => t.id === trackId);
    if (!track) return null;

    const wasPlaying = this.isAmbientPlaying;
    this.currentAmbientTrack = track;

    if (!this.ambientAudio) {
      this.ambientAudio = new Audio();
      this.ambientAudio.loop = true;
    }

    this.ambientAudio.src = track.url;
    this.ambientAudio.loop = true;
    this.ambientAudio.volume = this.isMuted ? 0 : this.ambientVolume;

    if (wasPlaying) {
      this.playAmbient();
    }

    return track;
  }

  public getCurrentAmbientTrack(): AmbientTrack | null {
    return this.currentAmbientTrack;
  }

  public playAmbient(): void {
    if (!this.ambientAudio) {
      if (this.currentAmbientTrack) {
        this.setAmbientTrack(this.currentAmbientTrack.id);
      } else if (AMBIENT_TRACKS.length > 0) {
        this.setAmbientTrack(AMBIENT_TRACKS[0].id);
      }
    }

    if (this.ambientAudio) {
      this.ambientAudio.loop = true;
      this.ambientAudio.volume = this.isMuted ? 0 : this.ambientVolume;
      this.isAmbientPlaying = true;
      const p = this.ambientAudio.play();
      if (p) {
        p.catch(() => {
          this.isAmbientPlaying = false;
        });
      }
    }
  }

  public stopAmbient(): void {
    if (this.ambientAudio) {
      this.ambientAudio.pause();
      this.ambientAudio.currentTime = 0;
    }
    this.isAmbientPlaying = false;
  }

  public toggleAmbient(): boolean {
    if (this.isAmbientPlaying) {
      this.stopAmbient();
      return false;
    } else {
      this.playAmbient();
      return true;
    }
  }

  public isAmbientActive(): boolean {
    return this.isAmbientPlaying;
  }

  public setAmbientVolume(volume: number): void {
    this.ambientVolume = Math.max(0, Math.min(1, volume));
    if (this.ambientAudio) {
      this.ambientAudio.volume = this.isMuted ? 0 : this.ambientVolume;
    }
  }

  public getAmbientVolume(): number {
    return this.ambientVolume;
  }
}
