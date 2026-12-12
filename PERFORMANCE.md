# Keyloom performance checks

## Results on December 12, 2026

Median of three isolated Chromium page contexts per build on this machine. The baseline used the existing November distribution. The final run included the locally served Helvetica Neue files and Geist Mono. Both builds were served as static files over loopback without HTTP compression. The workload opens the English simulator with default preferences, waits for network idle, then types a 44-character pangram three times at a requested 45 ms key delay. A fixed random value picks the same starting prompt.

| Measurement | Before | After |
| --- | ---: | ---: |
| Initial resource bodies | 4,933,223 B | 534,952 B |
| Renderer task time through startup | 420 ms | 257 ms |
| Used JS heap after startup | 1,728,492 B | 1,371,004 B |
| Renderer task time during typing | 1,679 ms | 1,625 ms |
| Layout count during typing | 477 | 516 |
| Static distribution, apparent bytes | 197,768,260 | 122,980,277 |

Initial transfer fell 89.2%. Keys that have never been pressed can cause later requests. The benchmark excludes those transfers from startup. The original pack was fetched eagerly. Two common samples now warm the cache and decoded buffers have a 12 MiB budget. If the mapped key takes more than 35 ms on a cold fetch, the player can use a decoded sample from that pack for the first press. Lossless FLAC replaces eligible PCM WAV files in the distribution. The full source files remain in the workspace.

The distribution shrank 37.8% while adding 88 packs and the game. The JS heap reading excludes native media buffers and GPU memory. Renderer task duration excludes some work in browser processes. Layout count rose, and the typing task time ranges overlapped (1.57–1.75 s before, 1.60–1.84 s after). There is no strong evidence of a typing CPU improvement. No 100× speedup or 99.9% resource reduction was measured. These are local measurements, not field data or CDN transfer estimates.

## Reproduce

Use Node 22.23.4 or newer. Run the following from the project root.

```sh
npm ci
npm run check
npm run build
npm run preview -- --host 127.0.0.1 --port 4321
```

In a second shell, point CHROMIUM at an installed browser if it differs from /usr/bin/chromium.

```sh
npm test -- http://127.0.0.1:4321/
npm run benchmark -- http://127.0.0.1:4321/
du -sb dist
```

To repeat the uncompressed transfer measurement exactly, serve dist with Python's static HTTP server in place of preview. Run the benchmark separately for each distribution. The smoke test checks the 550 kB initial budget, two-sample warmup, font requests, game isolation, search, row playback, backgrounds, shared settings, typing, results, navigation and mobile categories. The production build validates all catalog references and excludes superseded WAVs from dist. A separate Chromium decode pass successfully decoded all 2,955 keyboard samples.
