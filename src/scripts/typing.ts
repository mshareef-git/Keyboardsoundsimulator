// Typing practice and analytics engine with Timed modes & Cadence Telemetry

import type { TypingPrompt } from '../data/typing-prompts';
import { storage, type StoredSession } from './storage';

export interface WpmHistoryPoint {
  time: number;
  wpm: number;
  rawWpm: number;
  accuracy: number;
}

export interface TypingMetrics {
  wpm: number;
  rawWpm: number;
  accuracy: number;
  cpm: number;
  errors: number;
  correctChars: number;
  totalKeystrokes: number;
  elapsedSeconds: number;
  timeLeft: number;
  progressPercent: number;
  mistypedChars: Record<string, number>;
  wpmHistory: WpmHistoryPoint[];
  peakWpm: number;
  consistencyScore: number;
}

export type MetricsUpdateCallback = (metrics: TypingMetrics) => void;
export type SessionCompleteCallback = (
  session: StoredSession,
  isNewBest: boolean,
  prevSession: StoredSession | null,
  detailedMetrics: TypingMetrics,
) => void;

export class TypingEngine {
  private currentPrompt: TypingPrompt;
  private typedChars: string[] = [];
  private charStatus: ('correct' | 'incorrect' | 'pending')[] = [];
  private mistypedChars: Record<string, number> = {};

  private timedDuration: number = 30; // 15, 30, 60 or 0 for standard prompt
  private startTime: number | null = null;
  private lastKeystrokeTime: number | null = null;
  private intervals = 0;
  private meanInterval = 0;
  private sumSquares = 0;
  private timerInterval: number | null = null;
  private elapsedSeconds: number = 0;
  private isFinished: boolean = false;
  private totalKeystrokes: number = 0;
  private errorCount: number = 0;
  private correctCount: number = 0;
  private peakWpm: number = 0;
  private wpmHistory: WpmHistoryPoint[] = [];

  private onMetricsUpdate: MetricsUpdateCallback | null = null;
  private onSessionComplete: SessionCompleteCallback | null = null;

  constructor(private getPrompt: (length?: TypingPrompt['length']) => TypingPrompt) {
    this.currentPrompt = this.getPrompt();
    this.initPromptState();
  }

  public setTimedDuration(seconds: number): void {
    this.timedDuration = seconds;
    this.reset();
  }

  public getTimedDuration(): number {
    return this.timedDuration;
  }

  public setPrompt(prompt: TypingPrompt): void {
    this.currentPrompt = prompt;
    this.reset();
  }

  public nextRandomPrompt(length?: 'short' | 'medium' | 'long'): TypingPrompt {
    this.currentPrompt = this.getPrompt(length);
    this.reset();
    return this.currentPrompt;
  }

  public getCurrentPrompt(): TypingPrompt {
    return this.currentPrompt;
  }

  public setOnMetricsUpdate(cb: MetricsUpdateCallback): void {
    this.onMetricsUpdate = cb;
  }

  public setOnSessionComplete(cb: SessionCompleteCallback): void {
    this.onSessionComplete = cb;
  }

  private initPromptState(): void {
    const text = this.currentPrompt.text;
    this.charStatus = new Array(text.length).fill('pending');
    this.typedChars = [];
    this.mistypedChars = {};
    this.elapsedSeconds = 0;
    this.isFinished = false;
    this.totalKeystrokes = 0;
    this.errorCount = 0;
    this.correctCount = 0;
    this.peakWpm = 0;
    this.wpmHistory = [];
    this.lastKeystrokeTime = null;
    this.intervals = this.meanInterval = this.sumSquares = 0;

    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    this.startTime = null;
  }

  public reset(): void {
    this.initPromptState();
    this.emitMetrics();
  }

  public handleInput(char: string, isBackspace: boolean = false): void {
    if (this.isFinished || (isBackspace && this.typedChars.length === 0)) return;
    if (this.startTime && this.timedDuration && Date.now() - this.startTime >= this.timedDuration * 1000) {
      this.finishSession();
      return;
    }

    const now = performance.now();

    // Start timer on first keystroke
    if (!this.startTime) {
      this.startTime = Date.now();
      this.timerInterval = window.setInterval(() => {
        if (this.startTime && !this.isFinished) {
          this.elapsedSeconds = Math.max(1, Math.round((Date.now() - this.startTime) / 1000));

          const currentMetrics = this.computeMetrics();

          // Sample WPM history every second
          this.wpmHistory.push({
            time: this.elapsedSeconds,
            wpm: currentMetrics.wpm,
            rawWpm: currentMetrics.rawWpm,
            accuracy: currentMetrics.accuracy,
          });

          if (currentMetrics.wpm > this.peakWpm) {
            this.peakWpm = currentMetrics.wpm;
          }

          // In timed mode, check for countdown expiry
          if (this.timedDuration > 0 && this.elapsedSeconds >= this.timedDuration) {
            this.finishSession();
            return;
          }

          this.emitMetrics();
        }
      }, 1000);
    }

    // Keystroke cadence recording
    if (this.lastKeystrokeTime !== null) {
      const interval = now - this.lastKeystrokeTime;
      if (interval > 10 && interval < 3000) {
        // Online variance avoids scanning all previous intervals per keystroke.
        const delta = interval - this.meanInterval;
        this.meanInterval += delta / ++this.intervals;
        this.sumSquares += delta * (interval - this.meanInterval);
      }
    }
    this.lastKeystrokeTime = now;

    const targetText = this.currentPrompt.text;
    const currentIndex = this.typedChars.length;

    if (isBackspace) {
      if (currentIndex > 0) {
        this.typedChars.pop();
        const prevIdx = currentIndex - 1;
        if (this.charStatus[prevIdx] === 'correct') {
          this.correctCount = Math.max(0, this.correctCount - 1);
        }
        this.charStatus[prevIdx] = 'pending';
        this.emitMetrics();
      }
      return;
    }

    // If reached end of prompt in timed mode, seamlessly append another sentence
    if (currentIndex >= targetText.length) {
      if (this.timedDuration > 0) {
        const next = this.getPrompt();
        this.currentPrompt = {
          ...this.currentPrompt,
          text: this.currentPrompt.text + ' ' + next.text,
        };
        const needed = this.currentPrompt.text.length - this.charStatus.length;
        for (let i = 0; i < needed; i++) {
          this.charStatus.push('pending');
        }
      } else {
        return;
      }
    }

    this.totalKeystrokes++;
    const expectedChar = this.currentPrompt.text[currentIndex];

    // Match exact char or case-insensitively for letters (so capital letters don't cascade fail)
    const isMatch = char === expectedChar || char.toLowerCase() === expectedChar.toLowerCase();

    if (isMatch) {
      this.charStatus[currentIndex] = 'correct';
      this.correctCount++;
    } else {
      this.charStatus[currentIndex] = 'incorrect';
      this.errorCount++;
      const key = expectedChar === ' ' ? 'Space' : expectedChar;
      this.mistypedChars[key] = (this.mistypedChars[key] || 0) + 1;
    }

    this.typedChars.push(char);

    // If untimed mode (Prompt mode), finish on reaching end
    if (this.timedDuration === 0 && this.typedChars.length === this.currentPrompt.text.length) {
      this.finishSession();
    } else {
      this.emitMetrics();
    }
  }

  private finishSession(): void {
    this.isFinished = true;
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }

    const duration =
      this.timedDuration || Math.max(1, Math.round((Date.now() - (this.startTime || Date.now())) / 1000));
    this.elapsedSeconds = duration;

    const metrics = this.computeMetrics();
    const sessionRecord: StoredSession = {
      id: 'session-' + Date.now(),
      timestamp: Date.now(),
      wpm: metrics.wpm,
      accuracy: metrics.accuracy,
      cpm: metrics.cpm,
      errors: metrics.errors,
      totalKeystrokes: metrics.totalKeystrokes,
      durationSeconds: duration,
      promptTitle: this.currentPrompt.title,
    };

    const { isNewBest, prevSession } = storage.saveCompletedSession(sessionRecord);

    if (this.onSessionComplete) {
      this.onSessionComplete(sessionRecord, isNewBest, prevSession, metrics);
    }
    this.emitMetrics();
  }

  public computeMetrics(): TypingMetrics {
    const elapsedMinutes = Math.max(1 / 60, this.elapsedSeconds / 60);
    const wpm = Math.round(this.correctCount / 5 / elapsedMinutes);
    const rawWpm = Math.round(this.totalKeystrokes / 5 / elapsedMinutes);
    const cpm = Math.round(this.correctCount / elapsedMinutes);
    const accuracy =
      this.totalKeystrokes > 0
        ? Math.max(
            0,
            Math.min(
              100,
              Math.round(((this.totalKeystrokes - this.errorCount) / this.totalKeystrokes) * 100),
            ),
          )
        : 100;

    let progressPercent = 0;
    let timeLeft = 0;

    if (this.timedDuration > 0) {
      timeLeft = Math.max(0, this.timedDuration - this.elapsedSeconds);
      progressPercent = Math.min(100, Math.round((this.elapsedSeconds / this.timedDuration) * 100));
    } else {
      progressPercent = Math.min(
        100,
        Math.round((this.typedChars.length / this.currentPrompt.text.length) * 100),
      );
      timeLeft = this.elapsedSeconds;
    }

    // Compute consistency score based on standard deviation of keystroke intervals
    let consistencyScore = 0;
    if (this.intervals > 5) {
      const cv = (Math.sqrt(this.sumSquares / this.intervals) / this.meanInterval) * 100;
      consistencyScore = Math.max(50, Math.min(100, Math.round(100 - cv * 0.5)));
    }

    return {
      wpm,
      rawWpm,
      accuracy,
      cpm,
      errors: this.errorCount,
      correctChars: this.correctCount,
      totalKeystrokes: this.totalKeystrokes,
      elapsedSeconds: this.elapsedSeconds,
      timeLeft,
      progressPercent,
      mistypedChars: { ...this.mistypedChars },
      wpmHistory: [...this.wpmHistory],
      peakWpm: Math.max(this.peakWpm, wpm),
      consistencyScore,
    };
  }

  private emitMetrics(): void {
    if (this.onMetricsUpdate) {
      this.onMetricsUpdate(this.computeMetrics());
    }
  }

  public getCharStatusList(): ('correct' | 'incorrect' | 'pending')[] {
    return this.charStatus;
  }

  public getTypedCharacter(index: number) {
    return this.typedChars[index];
  }

  public getCurrentIndex(): number {
    return this.typedChars.length;
  }
}
