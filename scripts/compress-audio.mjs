import createFlac from 'libflacjs';
import { Encoder } from 'libflacjs/lib/encoder.js';
import fs from 'node:fs';
import { createHash } from 'node:crypto';

const flac = createFlac('release.asmjs');
if (!flac.isReady()) await new Promise((resolve) => flac.on('ready', resolve));

// Only convert uncompressed 16-bit PCM. Keep unsupported formats intact.
function readPCM(source) {
  const wav = fs.readFileSync(source);
  if (wav.toString('ascii', 0, 4) !== 'RIFF' || wav.toString('ascii', 8, 12) !== 'WAVE') return;
  let channels, sampleRate;
  for (let offset = 12; offset + 8 <= wav.length;) {
    const id = wav.toString('ascii', offset, offset + 4);
    const size = wav.readUInt32LE(offset + 4);
    offset += 8;
    if (offset + size > wav.length) return;
    if (id === 'fmt ') {
      if (size < 16 || wav.readUInt16LE(offset) !== 1 || wav.readUInt16LE(offset + 14) !== 16) return;
      channels = wav.readUInt16LE(offset + 2);
      sampleRate = wav.readUInt32LE(offset + 4);
    }
    if (id === 'data' && channels && size && size % (channels * 2) === 0) {
      const pcm = new Int16Array(wav.buffer, wav.byteOffset + offset, size / 2);
      return { wav, pcm, channels, sampleRate };
    }
    offset += size + (size % 2);
  }
}

// RMS of the sample-to-sample change relative to overall signal level.
// Rate scaling keeps the brightness ranking comparable across sample rates.
export function brightness(source) {
  const data = readPCM(source);
  if (!data) return;
  const { pcm, channels, sampleRate } = data;
  let energy = 0,
    delta = 0;
  for (let i = channels; i < pcm.length; i++) {
    energy += pcm[i] ** 2;
    delta += (pcm[i] - pcm[i - channels]) ** 2;
  }
  if (energy) return sampleRate * Math.sqrt(delta / energy);
}

export function compress(source, destination) {
  const data = readPCM(source);
  if (!data) return;
  const { wav, pcm, channels, sampleRate } = data;
  const hash = createHash('sha256').update(wav).digest('hex').slice(0, 12);
  const target = destination.replace(/\.wav$/i, '.' + hash + '.flac');
  if (fs.existsSync(target)) return target;
  const totalSamples = pcm.length / channels;
  const encoder = new Encoder(flac, {
    channels,
    sampleRate,
    totalSamples,
    bitsPerSample: 16,
    compression: 5,
    verify: true,
  });
  try {
    if (!encoder.encode(Int32Array.from(pcm), totalSamples) || !encoder.encode())
      throw Error('FLAC conversion failed for ' + source);
    const bytes = encoder.getSamples();
    if (bytes.length >= wav.length) return;
    fs.writeFileSync(target, bytes);
    return target;
  } finally {
    encoder.destroy();
  }
}
