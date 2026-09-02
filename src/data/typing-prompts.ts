// Curated typing prompts for practice and speed testing (Accessible, Everyday English)

export interface TypingPrompt {
  id: string;
  title: string;
  category: 'Craftsmanship' | 'Philosophy' | 'Everyday Life' | 'Literature' | 'Nature & Calm';
  difficulty: 'easy' | 'medium' | 'hard';
  length: 'short' | 'medium' | 'long';
  text: string;
}

export const TYPING_PROMPTS: TypingPrompt[] = [
  {
    id: 'craft-1',
    title: 'The Art of the Keypress',
    category: 'Craftsmanship',
    difficulty: 'easy',
    length: 'short',
    text: 'A good keyboard turns everyday writing into a pleasure. With every gentle tap, crisp sound and smooth bounce, our fingers dance from one thought to the next with effortless comfort.'
  },
  {
    id: 'craft-2',
    title: 'Morning Workspace',
    category: 'Everyday Life',
    difficulty: 'easy',
    length: 'short',
    text: 'A quiet morning, warm coffee beside the desk, and the steady tap of keys under your fingertips. It is in these peaceful moments that great ideas find their voice.'
  },
  {
    id: 'nature-1',
    title: 'Rain on the Window',
    category: 'Nature & Calm',
    difficulty: 'easy',
    length: 'short',
    text: 'Outside the window, soft raindrops tap against the glass like a slow, rhythmic drum. Inside, the warm glow of the lamp creates a quiet sanctuary of deep focus and calm.'
  },
  {
    id: 'phil-1',
    title: 'State of Flow',
    category: 'Philosophy',
    difficulty: 'easy',
    length: 'short',
    text: 'In the state of pure flow, the fingers move ahead of conscious thought. Rhythm overtakes hesitation, and the boundary between writer and machine gently dissolves.'
  },
  {
    id: 'phil-2',
    title: 'The Joy of Writing',
    category: 'Philosophy',
    difficulty: 'medium',
    length: 'medium',
    text: 'Writing is not merely putting words on paper; it is the art of giving shape to our thoughts. When we type with steady rhythm, our mind clears, and ideas blossom with remarkable clarity.'
  },
  {
    id: 'nature-2',
    title: 'Walking through Autumn Leaves',
    category: 'Nature & Calm',
    difficulty: 'medium',
    length: 'medium',
    text: 'Crisp autumn air brings a refreshing chill to the woods. Golden leaves drift gently down from tall oak branches, blanketing the winding gravel trail in amber and rust.'
  },
  {
    id: 'lit-1',
    title: 'The Seaside Lantern',
    category: 'Literature',
    difficulty: 'medium',
    length: 'short',
    text: 'The evening tide rolled across the pebbles with a low, perpetual roar, carrying the cool salt mist into the quiet harbor under an arch of pale stars.'
  },
  {
    id: 'lit-2',
    title: 'An Old Bookshop',
    category: 'Literature',
    difficulty: 'medium',
    length: 'medium',
    text: 'The wooden shelves smelled of aged paper and leather bindings. High windows let through dusty sunbeams that illuminated forgotten stories waiting patiently to be discovered.'
  },
  {
    id: 'life-1',
    title: 'Small Daily Rituals',
    category: 'Everyday Life',
    difficulty: 'easy',
    length: 'short',
    text: 'The simplest rituals bring the greatest peace. Preparing a fresh cup of tea, opening a blank page, and listening to the rhythmic clicking of keys as the day begins.'
  },
  {
    id: 'craft-3',
    title: 'Finding Your Cadence',
    category: 'Craftsmanship',
    difficulty: 'medium',
    length: 'medium',
    text: 'Speed is naturally born from steady accuracy. When you focus on smooth movement rather than rushing ahead, typing feels as effortless and fluid as taking a deep breath.'
  }
];

export function getRandomPrompt(filterLength?: 'short' | 'medium' | 'long'): TypingPrompt {
  const filtered = filterLength 
    ? TYPING_PROMPTS.filter(p => p.length === filterLength)
    : TYPING_PROMPTS;
  const list = filtered.length > 0 ? filtered : TYPING_PROMPTS;
  const index = Math.floor(Math.random() * list.length);
  return list[index];
}
