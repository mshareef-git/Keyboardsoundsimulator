import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const kbSoundsDir = path.join(rootDir, 'THINGS', 'Keyboard sound');
const ambientSoundsDir = path.join(rootDir, 'THINGS', 'ambient sounds');

const pubMediaKbDir = path.join(rootDir, 'public', 'media', 'keyboard');
const pubMediaAmbientDir = path.join(rootDir, 'public', 'media', 'ambient');

const soundPackManifestFile = path.join(rootDir, 'src', 'data', 'sound-packs.generated.ts');
const ambientManifestFile = path.join(rootDir, 'src', 'data', 'ambient-tracks.ts');

// Ensure output directories exist
fs.mkdirSync(pubMediaKbDir, { recursive: true });
fs.mkdirSync(pubMediaAmbientDir, { recursive: true });
fs.mkdirSync(path.dirname(soundPackManifestFile), { recursive: true });

// Curated metadata for display names, categories, descriptions
const packMetadataOverrides = {
  '8 bit': {
    name: '8-Bit Retro Arcade',
    category: 'Gaming & Digital',
    tags: ['retro', 'chiptune', 'arcade', 'game'],
    description: 'Crisp 8-bit synthetic bleeps inspired by classic arcade systems.'
  },
  'Dino_Alpacas': {
    name: 'Durock Alpaca (Lubed)',
    category: 'Mechanical Switches',
    tags: ['linear', 'smooth', 'lubed', 'custom'],
    description: 'Buttery smooth linear switches with a satisfying deep bottom-out.'
  },
  'Farts': {
    name: 'Fart Soundboard',
    category: 'Novelty & Fun',
    tags: ['novelty', 'fun', 'foley', 'comedy'],
    description: 'Hilarious assortment of slapstick acoustic effects.'
  },
  'Fight': {
    name: 'Combat Hits & Punches',
    category: 'Action & Impact',
    tags: ['action', 'impact', 'combat', 'foley'],
    description: 'Dynamic martial arts impacts and punch sound effects.'
  },
  'Glass': {
    name: 'Crystal Glass Taps',
    category: 'Novelty & Fun',
    tags: ['glass', 'acoustic', 'percussion', 'bright'],
    description: 'Fragile, high-pitched clinks and glass clatter.'
  },
  'Kalimba': {
    name: 'Acoustic Kalimba Thumb Piano',
    category: 'Musical & Tonal',
    tags: ['musical', 'melodic', 'acoustic', 'calm'],
    description: 'Soothing wooden thumb piano tines tuned to harmonic notes.'
  },
  'Koala': {
    name: 'Durock Koala Tactile',
    category: 'Mechanical Switches',
    tags: ['tactile', 'medium', 'custom', 'snappy'],
    description: 'Prominent, rounded tactile bump with a full-bodied clack.'
  },
  'Lincoln Typewriter': {
    name: 'Vintage Lincoln Typewriter',
    category: 'Mechanical Switches',
    tags: ['typewriter', 'vintage', 'clicky', 'metallic'],
    description: 'Heavy mechanical typewriter hammers striking paper with carriage returns.'
  },
  'Piano': {
    name: 'Grand Piano Notes',
    category: 'Musical & Tonal',
    tags: ['musical', 'piano', 'melodic', 'harmonic'],
    description: 'Rich acoustic grand piano multi-octave pitch strikes.'
  },
  'Press': {
    name: 'Heavy Industrial Press',
    category: 'Device Profiles',
    tags: ['industrial', 'heavy', 'firm', 'thock'],
    description: 'Firm mechanical push buttons with a deep tactile response.'
  },
  'Razer Green (Blackwidow Elite) - Akira': {
    name: 'Razer Green (Blackwidow Elite)',
    category: 'Device Profiles',
    tags: ['clicky', 'gaming', 'loud', 'tactile'],
    description: 'High-pitch clicky gaming switch with a sharp audible actuation.'
  },
  'Saber': {
    name: 'Plasma Light Saber',
    category: 'Action & Impact',
    tags: ['action', 'scifi', 'energy', 'laser'],
    description: 'Sci-fi energy blade hums and resonant plasma swings.'
  },
  'Sword': {
    name: 'Steel Sword Clash',
    category: 'Action & Impact',
    tags: ['action', 'metal', 'blade', 'clash'],
    description: 'Sharp medieval blade strikes and metallic friction.'
  },
  'Thocks': {
    name: 'Deep Thocky Keycaps',
    category: 'Mechanical Switches',
    tags: ['thock', 'deep', 'lubed', 'custom'],
    description: 'Ultra-deep bassy sound signature favored by custom keyboard builders.'
  },
  'Trust_GXT_865_ASTA': {
    name: 'Trust GXT 865 Asta Mechanical',
    category: 'Device Profiles',
    tags: ['gaming', 'red switch', 'clack', 'oem'],
    description: 'Budget gaming keyboard sound with light linear red switches.'
  },
  'akko_lavender_purples': {
    name: 'Akko CS Lavender Purple',
    category: 'Mechanical Switches',
    tags: ['tactile', 'poppy', 'popular', 'snappy'],
    description: 'Poppy, high-pitched tactile switch with an early tactile bump.'
  },
  'animal_crossing_nl': {
    name: 'Animal Crossing Animalese',
    category: 'Gaming & Digital',
    tags: ['game', 'nintendo', 'cute', 'voice'],
    description: 'Iconic animalese chatter sound bites from Animal Crossing New Leaf.'
  },
  'banana split lubed': {
    name: 'Banana Split Macho (Lubed)',
    category: 'Mechanical Switches',
    tags: ['linear', 'lubed', 'creamy', 'thock'],
    description: 'Beloved creamy linear switch with a distinctive muted pop.'
  },
  'boxjade': {
    name: 'Kailh Box Jade Thick Click',
    category: 'Mechanical Switches',
    tags: ['clicky', 'loud', 'clickbar', 'satisfying'],
    description: 'Heavy tactile clickbar mechanism delivering the crispest mechanical click.'
  },
  'bullet_passing': {
    name: 'Bullet Whiz & Flyby',
    category: 'Action & Impact',
    tags: ['action', 'whiz', 'speed', 'projectile'],
    description: 'High-speed projectile flybys and ricochet sounds.'
  },
  'chalks': {
    name: 'Chalk on Blackboard',
    category: 'Novelty & Fun',
    tags: ['chalk', 'texture', 'acoustic', 'scratch'],
    description: 'Subtle textural chalk taps and strokes on a slate board.'
  },
  'cherrymx-black-abs': {
    name: 'Cherry MX Black (ABS Keycaps)',
    category: 'Mechanical Switches',
    tags: ['linear', 'heavy', 'classic', 'abs'],
    description: 'Classic heavy linear switch paired with bright ABS keycap profile.'
  },
  'cherrymx-black-pbt': {
    name: 'Cherry MX Black (PBT Keycaps)',
    category: 'Mechanical Switches',
    tags: ['linear', 'heavy', 'deep', 'pbt'],
    description: 'Classic heavy linear switch with dense, deeper PBT keycap resonance.'
  },
  'cherrymx-blue-abs': {
    name: 'Cherry MX Blue (ABS Keycaps)',
    category: 'Mechanical Switches',
    tags: ['clicky', 'classic', 'sharp', 'abs'],
    description: 'The archetype clicky mechanical switch with prominent click jacket.'
  },
  'cherrymx-blue-pbt': {
    name: 'Cherry MX Blue (PBT Keycaps)',
    category: 'Mechanical Switches',
    tags: ['clicky', 'classic', 'crisp', 'pbt'],
    description: 'Clicky switch resonance softened by thick textured PBT caps.'
  },
  'cherrymx-brown-pbt': {
    name: 'Cherry MX Brown (PBT Keycaps)',
    category: 'Mechanical Switches',
    tags: ['tactile', 'classic', 'subtle', 'pbt'],
    description: 'Subtle, gentle tactile bump suitable for office and daily typing.'
  },
  'cherrymx-red-abs': {
    name: 'Cherry MX Red (ABS Keycaps)',
    category: 'Mechanical Switches',
    tags: ['linear', 'light', 'popular', 'abs'],
    description: 'Lightweight 45g linear actuation with crisp ABS bottom-out.'
  },
  'cherrymx-red-pbt': {
    name: 'Cherry MX Red (PBT Keycaps)',
    category: 'Mechanical Switches',
    tags: ['linear', 'light', 'smooth', 'pbt'],
    description: 'Light linear actuation with deeper, muted PBT acoustic resonance.'
  },
  'cloth': {
    name: 'Textile Fabric Rustle',
    category: 'Novelty & Fun',
    tags: ['fabric', 'soft', 'subtle', 'asmr'],
    description: 'Soft, gentle fabric and cloth rustling ASMR keyboard effect.'
  },
  'eg-oreo': {
    name: 'Everglide Oreo Tactile',
    category: 'Mechanical Switches',
    tags: ['tactile', 'crisp', 'custom', 'smoky'],
    description: 'Medium tactile switch with a crisp mid-travel actuation bump.'
  },
  'glitch': {
    name: 'Digital Cyber Glitch',
    category: 'Gaming & Digital',
    tags: ['glitch', 'scifi', 'cyber', 'digital'],
    description: 'Electromagnetic static, stutter bursts, and cybernetic glitches.'
  },
  'gx-verdock': {
    name: 'GX Verdock Mechanical',
    category: 'Device Profiles',
    tags: ['gaming', 'linear', 'clack', 'budget'],
    description: 'Stiff gaming switch acoustics with distinct plastic bottom-out.'
  },
  'horse': {
    name: 'Horse Trot & Gallop',
    category: 'Novelty & Fun',
    tags: ['animal', 'foley', 'hoof', 'rhythm'],
    description: 'Rhythmic wooden horseshoe trotting and clip-clop sounds.'
  },
  'nk-cream': {
    name: 'NovelKeys Cream (Original)',
    category: 'Mechanical Switches',
    tags: ['linear', 'pom', 'creamy', 'signature'],
    description: 'All-POM housing linear switch that becomes ultra-smooth over time.'
  },
  'osu': {
    name: 'osu! Rhythm Game Hits',
    category: 'Gaming & Digital',
    tags: ['rhythm', 'game', 'crisp', 'percussion'],
    description: 'Punchy feedback sound effects from the popular rhythm game osu!.'
  },
  'penumbra': {
    name: 'Penumbra Horror Atmosphere',
    category: 'Gaming & Digital',
    tags: ['dark', 'ambient', 'game', 'scifi'],
    description: 'Eerie, resonant acoustic pulses with deep subterranean reverb.'
  },
  'shadowgun': {
    name: 'Tactical Gunshot',
    category: 'Action & Impact',
    tags: ['action', 'firearm', 'punchy', 'loud'],
    description: 'Crisp tactical firearm shot and shell ejection sound.'
  },
  'shutter': {
    name: 'Vintage Camera Shutter',
    category: 'Novelty & Fun',
    tags: ['camera', 'vintage', 'click', 'shutter'],
    description: 'Mechanical SLR camera mirror flips and shutter actuation clicks.'
  },
  'sine bumps 2': {
    name: 'Sine Wave Bumps',
    category: 'Musical & Tonal',
    tags: ['synth', 'sine', 'warm', 'bass'],
    description: 'Warm sine-wave bass plucks and smooth sub-harmonic pulses.'
  },
  'tealios-v2_Akira': {
    name: 'ZealPC Tealios V2 (PBT)',
    category: 'Mechanical Switches',
    tags: ['linear', 'premium', 'ultra-smooth', 'pbt'],
    description: 'Premium ultra-smooth enthusiast linear switch with polished stems.'
  },
  'trails-in-the-sky': {
    name: 'Trails in the Sky Menu UI',
    category: 'Gaming & Digital',
    tags: ['rpg', 'falcom', 'ui', 'chime'],
    description: 'Nostalgic Japanese RPG menu selection chimes and cursor sounds.'
  },
  'water': {
    name: 'Water Droplets & Splashes',
    category: 'Novelty & Fun',
    tags: ['water', 'droplets', 'natural', 'peaceful'],
    description: 'Gentle water splashes and crisp cavern water droplets.'
  }
};

// 1. Process Keyboard Sound Packs
const soundPacks = [];
const packFolders = fs.readdirSync(kbSoundsDir).filter(f => {
  const full = path.join(kbSoundsDir, f);
  return fs.statSync(full).isDirectory();
});

console.log(`Found ${packFolders.length} sound pack folders.`);

for (const folderName of packFolders) {
  const folderPath = path.join(kbSoundsDir, folderName);
  const safePackId = folderName.toLowerCase().replace(/[^a-z0-9_-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  const pubPackDir = path.join(pubMediaKbDir, safePackId);
  fs.mkdirSync(pubPackDir, { recursive: true });

  const allFilesInFolder = fs.readdirSync(folderPath);
  const audioFilesInFolder = allFilesInFolder.filter(f => /\.(wav|mp3|ogg|flac|m4a)$/i.test(f));
  
  let config = {};
  if (allFilesInFolder.includes('config.json')) {
    try {
      config = JSON.parse(fs.readFileSync(path.join(folderPath, 'config.json'), 'utf8'));
    } catch (e) {
      console.warn(`Failed to parse config.json in ${folderName}: ${e.message}`);
    }
  }

  // Copy all audio files to public dir with sanitized names
  const fileNameMap = new Map(); // originalFileName -> publicRelativeUrl
  for (const audioFile of audioFilesInFolder) {
    const srcFile = path.join(folderPath, audioFile);
    const ext = path.extname(audioFile);
    const base = path.basename(audioFile, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    const safeAudioFileName = `${base}${ext}`;
    const destFile = path.join(pubPackDir, safeAudioFileName);
    fs.copyFileSync(srcFile, destFile);
    const pubUrl = `/media/keyboard/${safePackId}/${safeAudioFileName}`;
    fileNameMap.set(audioFile, pubUrl);
  }

  // Build keycode mapping
  const defines = {};
  const origDefines = config.defines || {};
  for (const [keyNum, origAudioFile] of Object.entries(origDefines)) {
    if (fileNameMap.has(origAudioFile)) {
      defines[keyNum] = fileNameMap.get(origAudioFile);
    } else {
      const matched = audioFilesInFolder.find(f => f.toLowerCase() === String(origAudioFile).toLowerCase());
      if (matched && fileNameMap.has(matched)) {
        defines[keyNum] = fileNameMap.get(matched);
      }
    }
  }

  const allCopiedUrls = Array.from(fileNameMap.values());
  
  // Pick preview sound
  let previewUrl = null;
  if (config.sound && fileNameMap.has(config.sound)) {
    previewUrl = fileNameMap.get(config.sound);
  } else if (defines['57']) { // Space bar
    previewUrl = defines['57'];
  } else if (defines['28']) { // Enter
    previewUrl = defines['28'];
  } else if (defines['1']) { // Esc
    previewUrl = defines['1'];
  } else if (allCopiedUrls.length > 0) {
    previewUrl = allCopiedUrls[0];
  }

  const override = packMetadataOverrides[folderName] || {};
  const name = override.name || config.name || folderName;
  const category = override.category || 'Mechanical Switches';
  const tags = override.tags || ['keyboard', 'audio'];
  const description = override.description || 'Interactive acoustic sound pack.';

  soundPacks.push({
    id: safePackId,
    folderName,
    name,
    category,
    tags,
    description,
    audioCount: audioFilesInFolder.length,
    definesCount: Object.keys(defines).length,
    previewUrl,
    soundUrls: allCopiedUrls,
    defines
  });
}

// Sort sound packs alphabetically by name
soundPacks.sort((a, b) => a.name.localeCompare(b.name));

console.log(`Successfully generated metadata for ${soundPacks.length} sound packs.`);

// Write Sound Packs Manifest TypeScript file
const soundManifestCode = `// Auto-generated sound packs manifest - DO NOT EDIT DIRECTLY
// Generated by scripts/build-sound-manifest.mjs

export interface SoundPack {
  id: string;
  name: string;
  category: 'Mechanical Switches' | 'Device Profiles' | 'Musical & Tonal' | 'Gaming & Digital' | 'Action & Impact' | 'Novelty & Fun';
  tags: string[];
  description: string;
  audioCount: number;
  previewUrl: string;
  soundUrls: string[];
  defines: Record<string, string>; // Mechvibes scancode -> audio URL
}

export const SOUND_PACKS: SoundPack[] = ${JSON.stringify(soundPacks, null, 2)};

export const SOUND_CATEGORIES = [
  'All',
  'Mechanical Switches',
  'Device Profiles',
  'Musical & Tonal',
  'Gaming & Digital',
  'Action & Impact',
  'Novelty & Fun'
] as const;

export const DEFAULT_SOUND_PACK_ID = '${soundPacks.find(p => p.id.includes('cherrymx-brown') || p.id.includes('black-pbt'))?.id || soundPacks[0]?.id}';
`;

fs.writeFileSync(soundPackManifestFile, soundManifestCode, 'utf8');
console.log(`Wrote ${soundPackManifestFile}`);

// 2. Process Ambient Tracks
const ambientTracks = [];
const ambientCategories = fs.readdirSync(ambientSoundsDir).filter(f => {
  return fs.statSync(path.join(ambientSoundsDir, f)).isDirectory();
});

const ambientMetaMap = {
  'campfire': { name: 'Campfire Crackle', icon: '', description: 'Warm embers and soft glowing wood crackles.' },
  'droplets': { name: 'Cave Rain Droplets', icon: '', description: 'Rhythmic water droplets dripping in tranquility.' },
  'jungle': { name: 'Deep Tropical Jungle', icon: '', description: 'Rich tropical canopy wildlife and distant foliage rustle.' },
  'river': { name: 'Gentle Flowing River', icon: '', description: 'Soothing mountain creek flowing over smooth stones.' },
  'thunder': { name: 'Distant Thunderstorm', icon: '', description: 'Low rumbling thunder with continuous gentle rain.' },
  'waves': { name: 'Ocean Coastal Waves', icon: '', description: 'Calm rhythmic ocean surf rolling onto the beach.' },
  'wind': { name: 'Autumn Breeze & Wind', icon: '', description: 'Soft howling wind through pine trees.' },
  'birds': { name: 'Morning Forest Birds', icon: '', description: 'Cheerful morning birdsong in an open meadow.' },
  'cat-purring': { name: 'Cozy Cat Purr', icon: '', description: 'Deep, rhythmic soothing purrs of a sleeping cat.' },
  'crickets': { name: 'Summer Night Crickets', icon: '', description: 'Peaceful evening chorus of nighttime field crickets.' },
  'brown-noise': { name: 'Deep Brown Noise', icon: '', description: 'Lower-frequency warm rumble for deep focus.' },
  'pink-noise': { name: 'Balanced Pink Noise', icon: '', description: 'Natural balanced frequency spectrum for reading & flow.' },
  'white-noise': { name: 'Pure White Noise', icon: '', description: 'Even full-spectrum hiss that masks external distractions.' }
};

for (const cat of ambientCategories) {
  const catPath = path.join(ambientSoundsDir, cat);
  const pubCatDir = path.join(pubMediaAmbientDir, cat);
  fs.mkdirSync(pubCatDir, { recursive: true });

  const files = fs.readdirSync(catPath).filter(f => /\.(mp3|wav|ogg)$/i.test(f));
  for (const f of files) {
    const srcFile = path.join(catPath, f);
    const destFile = path.join(pubCatDir, f);
    fs.copyFileSync(srcFile, destFile);

    const baseKey = path.basename(f, path.extname(f)).toLowerCase();
    const id = `${cat}-${baseKey}`;
    const pubUrl = `/media/ambient/${cat}/${f}`;
    const meta = ambientMetaMap[baseKey] || {
      name: baseKey.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
      icon: '🎵',
      description: 'Atmospheric ambient soundscape.'
    };

    const categoryTitle = cat.charAt(0).toUpperCase() + cat.slice(1);

    ambientTracks.push({
      id,
      key: baseKey,
      name: meta.name,
      icon: meta.icon,
      category: categoryTitle,
      description: meta.description,
      url: pubUrl
    });
  }
}

console.log(`Processed ${ambientTracks.length} ambient tracks.`);

const ambientManifestCode = `// Auto-generated ambient tracks manifest - DO NOT EDIT DIRECTLY
// Generated by scripts/build-sound-manifest.mjs

export interface AmbientTrack {
  id: string;
  key: string;
  name: string;
  icon: string;
  category: 'Nature' | 'Animals' | 'Noise';
  description: string;
  url: string;
}

export const AMBIENT_TRACKS: AmbientTrack[] = ${JSON.stringify(ambientTracks, null, 2)};

export const AMBIENT_CATEGORIES = ['All', 'Nature', 'Animals', 'Noise'] as const;
`;

fs.writeFileSync(ambientManifestFile, ambientManifestCode, 'utf8');
console.log(`Wrote ${ambientManifestFile}`);
console.log('Static asset pipeline completed successfully!');
