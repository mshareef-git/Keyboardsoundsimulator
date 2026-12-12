// Original retelling written for this experience; one continuous story, no random pool.
export interface TypingPrompt {
  id: string;
  title: string;
  category: 'Literature';
  difficulty: 'easy' | 'medium' | 'hard';
  length: 'short' | 'medium' | 'long';
  text: string;
}
const story = `Sisyphus was a king who lived by the sea. Each morning he walked down to the boats. He liked the smell of warm bread and the sound of people at work. He loved his city so much that he never wanted to leave.

One night Death came to his door. Sisyphus saw a chain in his hand. He asked how it worked. When Death held it out, the king took it and locked it around him. For a while no one in the world could die. Then the gods found Death and set him free. This time they went with him to get the king.

They took Sisyphus to a hill. At the foot of the hill lay a stone as tall as his chest. All he had to do was roll it to the top. He put both hands on it and pushed. For a long time his feet slid in the dirt. Then the stone turned. A beetle ran out from under it and hid in the grass.

Halfway up he stopped to catch his breath. Far below he could see a light in a window. He wondered who was still awake. Then the stone pressed back against his hands and he had to move again.

At last he saw the other side of the hill. One more push would do it. He bent his knees and pushed as hard as he could. The stone tipped back. His heels cut two long lines in the dust as it drove him down the slope. They came to rest right where they had begun.

The next time up he knew where to put his feet. He stepped around the loose dirt. He rested his shoulder against a flat spot on the stone. At the top it rolled back again.

By now the window was dark. The moon hung over the hill. Sisyphus sat beside the stone until his hands felt warm again. Then he stood up. Somewhere down by the sea a baker would soon be making bread. He thought of that as he took the first step.

He came to know every part of the hill. He knew the loose stones, the sharp turns, and the places where the ground gave way. Each climb was the same, but it never felt exactly the same. The wind changed. The moon changed. His hands learned the shape of the rock.

At the top, the stone always rolled back. It crossed the ground with a deep sound and pulled dust into the air. Sisyphus watched it go, then walked down to meet it. He did not wait for a promise or a reward. He put his hands against the stone because the next climb had already begun.

The gods had given him the hill, the stone, and the task. They had not been able to decide what he would think while doing it. In that small space, between one push and the next, Sisyphus found something that still belonged to him. He could see the weight clearly and still choose to move.

So he pushed again. The stone rose. The stone fell. The moon crossed the sky, and the morning came. At the foot of the hill, Sisyphus rested for one breath, looked up, and began another climb.`.replace(/\s+/g, ' ').trim();
export const TYPING_PROMPTS: TypingPrompt[] = [{id:'sisyphus-eternal-ascent',title:'Sisyphus — The Eternal Ascent',category:'Literature',difficulty:'easy',length:'long',text:story}];
export function getRandomPrompt(_filterLength?: 'short' | 'medium' | 'long'): TypingPrompt {
  return {...TYPING_PROMPTS[0]};
}
