// Storage manager for persisting user preferences and session history

export interface StoredSession {
  id: string;
  timestamp: number;
  wpm: number;
  accuracy: number;
  cpm: number;
  errors: number;
  totalKeystrokes: number;
  durationSeconds: number;
  promptTitle: string;
}

export interface UserPreferences {
  version: number;
  themeMode: 'dark' | 'light';
  keyboardPresetId: string;
  caseColorId: string;
  soundPackId: string;
  soundVolume: number; // 0 to 1
  soundMuted: boolean;
  ambientTrackId: string | null;
  ambientVolume: number; // 0 to 1
  ambientPlaying: boolean;
  favoriteSoundIds: string[];
  recentSoundIds: string[];
  bestWpm: number;
  sessionHistory: StoredSession[];
}

const STORAGE_KEY = 'keyloom_user_state_v2';

const DEFAULT_PREFERENCES: UserPreferences = {
  version: 2,
  themeMode: 'dark',
  keyboardPresetId: 'oblivion_fullsize',
  caseColorId: 'charcoal',
  soundPackId: 'cherrymx-brown-pbt',
  soundVolume: 0.8,
  soundMuted: false,
  ambientTrackId: null,
  ambientVolume: 0.5,
  ambientPlaying: false,
  favoriteSoundIds: ['cherrymx-brown-pbt', 'akko_lavender_purples', 'kalimba', 'banana-split-lubed'],
  recentSoundIds: ['cherrymx-brown-pbt'],
  bestWpm: 0,
  sessionHistory: []
};

export class StorageService {
  private prefs: UserPreferences;

  constructor() {
    this.prefs = this.load();
  }

  public getPreferences(): UserPreferences {
    return { ...this.prefs };
  }

  public update(partial: Partial<UserPreferences>): void {
    this.prefs = { ...this.prefs, ...partial };
    this.save();
  }

  public addFavoriteSound(soundId: string): void {
    if (!this.prefs.favoriteSoundIds.includes(soundId)) {
      this.prefs.favoriteSoundIds.push(soundId);
      this.save();
    }
  }

  public removeFavoriteSound(soundId: string): void {
    this.prefs.favoriteSoundIds = this.prefs.favoriteSoundIds.filter(id => id !== soundId);
    this.save();
  }

  public toggleFavoriteSound(soundId: string): boolean {
    if (this.prefs.favoriteSoundIds.includes(soundId)) {
      this.removeFavoriteSound(soundId);
      return false;
    } else {
      this.addFavoriteSound(soundId);
      return true;
    }
  }

  public recordRecentSound(soundId: string): void {
    const list = this.prefs.recentSoundIds.filter(id => id !== soundId);
    list.unshift(soundId);
    this.prefs.recentSoundIds = list.slice(0, 8);
    this.save();
  }

  public saveCompletedSession(session: StoredSession): { isNewBest: boolean; prevSession: StoredSession | null } {
    const prevSession = this.prefs.sessionHistory[0] || null;
    const isNewBest = session.wpm > this.prefs.bestWpm;
    if (isNewBest) {
      this.prefs.bestWpm = session.wpm;
    }

    this.prefs.sessionHistory.unshift(session);
    if (this.prefs.sessionHistory.length > 20) {
      this.prefs.sessionHistory.pop();
    }

    this.save();
    return { isNewBest, prevSession };
  }

  private load(): UserPreferences {
    if (typeof window === 'undefined' || !window.localStorage) {
      return DEFAULT_PREFERENCES;
    }
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return DEFAULT_PREFERENCES;
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_PREFERENCES, ...parsed };
    } catch {
      return DEFAULT_PREFERENCES;
    }
  }

  private save(): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.prefs));
    } catch {
      // Ignore quota errors
    }
  }
}

export const storage = new StorageService();
