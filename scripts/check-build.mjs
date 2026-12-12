import { SOUND_PACKS } from '../src/data/sound-packs.generated.ts';
import { AMBIENT_TRACKS } from '../src/data/ambient-tracks.ts';
import fs from 'node:fs';
import assert from 'node:assert/strict';

const files = new Set(SOUND_PACKS.flatMap((pack) => pack.soundUrls));
for (const pack of SOUND_PACKS) {
  assert(files.has(pack.previewUrl), pack.name);
  for (const url of Object.values(pack.defines)) assert(files.has(url), pack.name);
}
for (const url of [...files, ...AMBIENT_TRACKS.map((t) => t.url)])
  assert(fs.statSync('dist' + url).size > 0, url);
// Astro copies public/ verbatim. Omit superseded WAVs and cached encodes from the deployment only.
for (const file of fs.readdirSync('dist/media/keyboard', { recursive: true })) {
  const url = '/media/keyboard/' + file.replaceAll('\\', '/');
  if (/\.(wav|flac)$/i.test(url) && !files.has(url)) fs.unlinkSync('dist' + url);
}
console.log(
  'Verified',
  files.size,
  'samples in',
  SOUND_PACKS.length,
  'packs and',
  AMBIENT_TRACKS.length,
  'loops',
);
