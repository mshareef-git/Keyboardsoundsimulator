// Curated emoji mappings specifically for Sound Effects and Ambient Soundscapes

export function getSoundEmoji(packId: string, packName: string = ''): string {
  const query = `${packId} ${packName}`.toLowerCase();

  if (query.includes('glass')) return '🥂';
  if (query.includes('banana')) return '🍌';
  if (query.includes('panda')) return '🐼';
  if (query.includes('alpaca') || query.includes('dino')) return '🦙';
  if (query.includes('8-bit') || query.includes('8 bit') || query.includes('arcade')) return '👾';
  if (query.includes('kalimba') || query.includes('piano')) return '🎵';
  if (query.includes('fart')) return '💨';
  if (query.includes('fight') || query.includes('punch') || query.includes('combat')) return '🥊';
  if (query.includes('animal crossing') || query.includes('animalese')) return '🍃';
  if (query.includes('osu')) return '🎯';
  if (query.includes('chalk')) return '🖍️';
  if (query.includes('bubble')) return '🫧';
  if (query.includes('camera') || query.includes('shutter')) return '📷';
  if (query.includes('shadowgun') || query.includes('gunshot')) return '💥';
  if (query.includes('horse')) return '🐴';
  if (query.includes('oreo')) return '🍪';
  if (query.includes('glitch')) return '⚡';
  if (query.includes('cloth') || query.includes('fabric')) return '🧵';
  if (query.includes('penumbra') || query.includes('horror')) return '🕯️';
  if (query.includes('typewriter')) return '📜';
  
  // Switch colors & types
  if (query.includes('red')) return '🔴';
  if (query.includes('blue')) return '🔵';
  if (query.includes('black') || query.includes('ink')) return '⚫';
  if (query.includes('brown')) return '🟤';
  if (query.includes('yellow')) return '🟡';
  if (query.includes('green')) return '🟢';
  if (query.includes('lavender') || query.includes('purple')) return '🪻';
  if (query.includes('silver') || query.includes('white')) return '⚪';
  if (query.includes('cream') || query.includes('pom')) return '🥛';
  if (query.includes('jade')) return '🧪';
  if (query.includes('navy')) return '⚓';
  if (query.includes('razer')) return '🟢';
  if (query.includes('boba')) return '🧋';
  if (query.includes('tealios') || query.includes('teal')) return '🩵';
  if (query.includes('zealios')) return '💜';

  return '⌨️';
}

export function getAmbientEmoji(trackId: string, trackName: string = ''): string {
  const query = `${trackId} ${trackName}`.toLowerCase();

  if (query.includes('campfire') || query.includes('fire')) return '🔥';
  if (query.includes('droplet') || query.includes('rain')) return '💧';
  if (query.includes('jungle') || query.includes('tropical')) return '🌴';
  if (query.includes('river') || query.includes('creek')) return '🌊';
  if (query.includes('thunder') || query.includes('storm')) return '⛈️';
  if (query.includes('waves') || query.includes('ocean')) return '🌊';
  if (query.includes('wind') || query.includes('breeze')) return '💨';
  if (query.includes('birds') || query.includes('bird')) return '🐦';
  if (query.includes('cat') || query.includes('purr')) return '🐱';
  if (query.includes('cricket') || query.includes('night')) return '🦗';
  if (query.includes('brown')) return '📻';
  if (query.includes('pink')) return '🎧';
  if (query.includes('white')) return '💨';

  return '🎧';
}
