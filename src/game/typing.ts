import { TypingEngine as Engine } from '../scripts/typing';
import { getRandomPrompt } from './typing-prompts';
export type { TypingMetrics } from '../scripts/typing';
export class TypingEngine extends Engine {
  constructor(){ super(getRandomPrompt); }
}
