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
  private pending = new Map<string, Promise<AudioBuffer | undefined>>();
  private cacheBytes = 0;
  private readonly maxBytes = 12 * 1024 * 1024;
  private playbackId = 0;
  public onAmbientError?: () => void;

  // Ambient audio track player (continuous looping background atmosphere)
  private ambientAudio: HTMLAudioElement | null = null;
  private currentAmbientTrack: AmbientTrack | null = null;
  private ambientVolume: number = 0.5;
  private isAmbientPlaying: boolean = false;

  constructor(initialPackId?: string) {
    const pack = SOUND_PACKS.find((p) => p.id === initialPackId) || SOUND_PACKS[0];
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

      this.warmPack();
    }
  }

  // Fetch common keys first, then decode other samples only when needed.
  private warmPack() {
    if (!this.audioCtx) return;
    const { defines, previewUrl } = this.currentPack;
    for (const url of new Set([defines['30'] || previewUrl, defines['57']])) {
      if (url) void this.decode(url);
    }
  }

  private decode(url: string) {
    const cached = this.bufferCache.get(url);
    if (cached) return Promise.resolve(cached);
    const existing = this.pending.get(url);
    if (existing) return existing;
    const task = fetch(url, { cache: 'force-cache' })
      .then(async (response) => {
        if (!response.ok || !this.audioCtx) return;
        const data = await this.audioCtx.decodeAudioData(await response.arrayBuffer());
        const size = data.length * data.numberOfChannels * 4;
        if (size <= this.maxBytes) {
          while (this.cacheBytes + size > this.maxBytes) {
            const [oldest, buffer] = this.bufferCache.entries().next().value!;
            this.bufferCache.delete(oldest);
            this.cacheBytes -= buffer.length * buffer.numberOfChannels * 4;
          }
          this.bufferCache.set(url, data);
          this.cacheBytes += size;
        }
        return data;
      })
      .catch(() => undefined)
      .finally(() => this.pending.delete(url));
    this.pending.set(url, task);
    return task;
  }

  public setSoundPack(packId: string): SoundPack | null {
    const found = SOUND_PACKS.find((p) => p.id === packId);
    if (found) {
      this.currentPack = found;
      this.warmPack();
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

    const pack = SOUND_PACKS.find((p) => p.id === packId);
    if (!pack) return;

    const sampleUrl =
      pack.defines['30'] || pack.defines['57'] || pack.defines['28'] || pack.soundUrls[0] || pack.previewUrl;
    if (!sampleUrl) return;

    this.playSample(sampleUrl);
  }

  public playKeySound(scancode: string): void {
    if (this.isMuted || !this.soundVolume) return;
    const { defines, soundUrls } = this.currentPack;
    const url = defines[scancode] || soundUrls[Number(scancode) % soundUrls.length] || soundUrls[0];
    if (!url) return;
    const fallback = this.bufferCache.get(defines['30'] || this.currentPack.previewUrl);
    void this.playSample(url, fallback);
  }

  private async playSample(url: string, fallback?: AudioBuffer) {
    const ctx = this.audioCtx;
    if (ctx && this.masterGain) {
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
      const cached = this.bufferCache.get(url);
      const start = performance.now();
      // Preserve the mapped key on fast connections. On a slow first fetch,
      // play a decoded key from the same pack while the requested key loads.
      const buffer =
        cached ||
        (await (fallback
          ? Promise.race([
              this.decode(url),
              new Promise<AudioBuffer>((resolve) => setTimeout(() => resolve(fallback), 35)),
            ])
          : this.decode(url))) ||
        fallback;
      if (this.isMuted || performance.now() - start > 1000) return;
      if (buffer) {
        if (cached) {
          this.bufferCache.delete(url);
          this.bufferCache.set(url, cached);
        }
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(this.masterGain);
        source.start();
        return;
      }
    }
    const audio = new Audio(url);
    audio.volume = this.soundVolume;
    void audio.play().catch(() => {});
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

    const track = AMBIENT_TRACKS.find((t) => t.id === trackId);
    if (!track) return null;

    const wasPlaying = this.isAmbientPlaying;
    this.currentAmbientTrack = track;

    if (!this.ambientAudio) {
      this.ambientAudio = new Audio();
      this.ambientAudio.loop = true;
    }

    this.playbackId++;
    this.ambientAudio.preload = 'none';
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
      const id = ++this.playbackId;
      const p = this.ambientAudio.play();
      if (p) {
        p.catch(() => {
          if (id !== this.playbackId) return;
          this.isAmbientPlaying = false;
          this.onAmbientError?.();
        });
      }
    }
  }

  public stopAmbient(): void {
    this.playbackId++;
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
