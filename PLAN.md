# Keyboard Sound Simulator: Implementation Plan

## Purpose

Build a polished, browser-based keyboard simulator, typing utility, and sound playground. This is a ground-up Astro application, not a visual or architectural copy of `THINGS/kbsim-master`.

The product must make its purpose clear immediately: users can test a keyboard, type against a prompt, hear configurable key sounds, add ambient audio, inspect keyboard events, and enter a focused Zen mode.

## Current Baseline

- Framework: Astro 7, TypeScript, no client UI framework or CSS framework.
- Existing application: unmodified Astro starter page only.
- Design authority: `DESIGN.md`.
- Reference implementation: `THINGS/kbsim-master`.
- Keyboard sound library: `THINGS/Keyboard sound`, 42 packs, each with a `config.json` mapping and local WAV/MP3 files.
- Ambient library: `THINGS/ambient sounds`, 13 local tracks in `animals`, `nature`, and `noise` folders.

## Non-Negotiable Product Principles

1. The keyboard is the visual and interactive centerpiece.
2. Keyboard sound, ambient sound, keyboard layout, physical form factor, and keycap theme are distinct concepts with explicit labels.
3. Audio must never autoplay. It starts only after a user action.
4. The full sound library must be browsable and searchable without loading all audio into memory.
5. The normal interface prioritizes a small set of meaningful live metrics. Detailed analytics belong in the completed-session state.
6. Zen mode must be a dedicated, distraction-free presentation, not merely a hidden sidebar.
7. The interface must work intentionally on desktop, tablet, and mobile.
8. Use modern `KeyboardEvent.code` and `KeyboardEvent.key`; do not use legacy `keyCode` for new code.
9. Follow `DESIGN.md`: warm cream canvas, restrained coral actions, dark product surfaces, serif display typography, and sparse shadows.
10. Keep the application lightweight. Audio files are loaded on demand only.

## Recommended Architecture

Use Astro for the static document and one client-side TypeScript module for the interactive app. Do not add React, Vue, Redux, or a sound library unless a concrete implementation limitation requires it.

Suggested file layout:

```text
src/
  components/
    KeyboardApp.astro          # Semantic app shell and initial render data
  data/
    keyboards.ts               # Logical layouts, physical board shapes, visual themes
    typing-prompts.ts          # Curated typing prompts
    sound-packs.generated.ts   # Generated keyboard sound manifest, do not hand-edit
    ambient-tracks.ts          # Ambient metadata
  layouts/
    Layout.astro               # Metadata, fonts, global document structure
  pages/
    index.astro                # Main application route
  scripts/
    app.ts                     # State, DOM updates, events, analytics, app init
    audio.ts                   # Lazy keyboard/ambient audio service
    keyboard.ts                # Key mapping and virtual keyboard renderer helpers
    storage.ts                 # Local preference/session persistence
  styles/
    global.css                 # Tokens, reset, layout, components, responsive rules
scripts/
  build-sound-manifest.mjs     # Reads THINGS/Keyboard sound and writes generated manifest
public/
  media/
    keyboard/                  # Copied/generated static keyboard sound files
    ambient/                   # Copied/generated ambient audio files
```

Keep the first implementation as a small number of readable modules. Split only where the concern is genuinely reusable: audio, keyboard data/rendering, local storage, and the application controller.

## Static Asset Pipeline

### Why a pipeline is required

The keyboard packs use inconsistent names, spaces, punctuation, multiple audio formats, and different mapping conventions. Their `config.json` files are useful input but cannot be trusted as the only display source: some maps reference missing files and some preview fields reference absent `sound.ogg` files.

### Build script responsibilities

Implement `scripts/build-sound-manifest.mjs` to:

1. Enumerate every immediate directory in `THINGS/Keyboard sound`.
2. Read the folder's `config.json`.
3. List actual audio files in that folder.
4. Create a stable ID from the folder name.
5. Create a normalized display name from curated overrides first, then the configuration name, then the folder name.
6. Attach curated tags/categories and optional descriptive metadata.
7. Retain only mapping entries that resolve to actual files.
8. Record all actual audio file paths for generic fallback selection.
9. Select a lightweight preview sample where possible. Do not use long full-recording files for previews.
10. Write a generated TypeScript manifest to `src/data/sound-packs.generated.ts`.
11. Copy or mirror media into URL-safe public paths such as `/media/keyboard/<pack-id>/<encoded-file>`.
12. Copy ambient files to `/media/ambient/<category>/<filename>` and generate/maintain their metadata.

The manifest should include only metadata and URL strings, never imported audio modules. Browser requests must happen only for selected/played media.

### Suggested sound-pack category taxonomy

- Mechanical switches: Cherry MX, Akko Lavender Purples, Banana Split Lubed, Box Jade, NK Cream, Tealios V2, EG Oreo.
- Device profiles: Razer Green, Trust GXT 865, GX-Verdock, Dino Alpacas, Koala, Thocks, Press.
- Musical and tonal: Piano, Kalimba, Sine Bumps.
- Games and digital: 8 Bit, Animal Crossing, osu!, Trails in the Sky, Penumbra, Glitch.
- Action: Fight, Sword, Saber, Bullet Passing, Gunshot.
- Foley and novelty: Water, Glass, Cloth, Chalks, Shutter, Horse, Farts, Lincoln Typewriter.

Each pack can have multiple tags. Do not force a misleading single category.

### Asset size constraint

The local media collection is approximately 191 MiB. Static output will be large if the full library is copied, but application startup must remain small because no audio is preloaded globally. A selected pack may preload its small set of known samples after user interaction; all other packs remain network-idle.

## Domain Models

### App state

Maintain a single in-memory state object. At minimum it includes:

```ts
type AppState = {
  activeView: 'playground' | 'inspector';
  zenMode: boolean;
  keyboardLayout: 'qwerty' | 'azerty' | 'qwertz' | 'colemak' | 'dvorak';
  formFactor: 'full' | 'tkl' | '75' | '65' | 'compact';
  keycapTheme: string;
  pressedCodes: Set<string>;
  lockedCodes: Set<string>;
  keyboardSound: { packId: string; muted: boolean; volume: number };
  ambient: { trackId: string | null; playing: boolean; volume: number };
  soundSearch: string;
  soundCategory: string | null;
  favoriteSoundIds: string[];
  recentSoundIds: string[];
  typingSession: TypingSession;
  inspectorEvent: KeyboardEventSnapshot | null;
};
```

### Key identity

Use `KeyboardEvent.code` as the canonical physical-key identifier. Virtual keys must expose an equivalent `code`. This allows physical and pointer interaction to update the same visual state and audio mapping.

Support duplicate physical keys correctly, such as `ShiftLeft`/`ShiftRight`, `ControlLeft`/`ControlRight`, and numpad keys. The keyboard renderer can map one keyboard event to all visually relevant keys when needed, but should avoid guessing from legends.

### Logical layouts and physical form factors

Keep these separate:

- Logical layout changes legends and expected typing input: QWERTY, AZERTY, QWERTZ, Colemak, Dvorak.
- Form factor changes visible physical keys: Full-size, TKL, 75%, 65%, compact.
- Keycap theme changes only visual styling: for example Ivory, Graphite, Clay, and Night.

Every selector must show a label and short explanatory description. Example: `Keyboard layout: QWERTY - familiar English-language arrangement`.

## Audio Service

Create `src/scripts/audio.ts` with a small native `HTMLAudioElement` service.

### Keyboard audio behavior

1. Do not play on repeated `keydown` while a code remains pressed.
2. For a press, choose a mapped sample using the selected pack's valid mappings.
3. Prefer special samples for space, enter, and backspace if mapped.
4. Fall back to a deterministic or randomized valid generic file in the selected pack.
5. Instantiate or clone a short-lived `Audio` object for overlapping keystrokes, set its volume from state, and handle rejected play promises without exposing an error to the user.
6. Cache URL metadata or reusable templates, but do not decode/load every pack up front.
7. A preview button plays one safe short sample and is separately labelled for assistive technology.
8. The first press/preview constitutes user activation; do not attempt playback during initial load.

### Ambient audio behavior

1. Maintain one looping `HTMLAudioElement` for ambient playback.
2. Track selection does not start playback automatically; it prepares the selected track and updates the UI.
3. Play/pause is explicit and uses a descriptive accessible label.
4. Ambient volume and keyboard sound volume are independent.
5. Changing tracks while playing stops/replaces the existing track cleanly and continues playback only after an explicit user action, unless the user initiated the track change while playback is already active.
6. Ensure cleanup pauses ambient audio on page unload and when Zen mode is closed only if the product decision is to stop it. Preferred behavior: ambient persists across normal and Zen modes.

## Main Workspace

### Header

- Product name and small mark at left.
- A concise purpose line, such as `Interactive keyboard simulator and typing lab`.
- Compact actions on the right: Inspector, Zen mode, and a visible keyboard-sound state.
- Do not use a marketing-style hero that pushes the application below the fold.

### Typing/session panel

Place at upper left on desktop.

Before typing:

- Explain the first action in one short sentence.
- Show an accessible focusable typing target/prompt.
- Provide duration and prompt controls in compact labelled form.
- Show a Start or Restart action when appropriate.

During typing:

- Make the current word/progress visually clear.
- Surface WPM and accuracy prominently.
- Show elapsed time/progress secondarily.
- Do not show every available metric simultaneously.

After completion:

- Replace the active test panel with a satisfying result state.
- Highlight WPM and accuracy first.
- Show errors, correct characters, elapsed time, consistency, and comparison to the previous session as supporting information.
- Preserve a compact sparkline or simple bar trend only if it is based on real session checkpoints. Do not add decorative fake charts.
- Offer clear actions: `Try again` and `New prompt`.

### Configuration panel

Place at upper right on desktop. Group controls under explicit headings:

- Keyboard: layout, form factor, keycap theme.
- Key sounds: selected pack, search/browse action, preview, mute, volume.
- Ambient: selected track, search/browse action, play/pause, volume.

Use custom, accessible buttons/listboxes or native controls styled clearly. Never present a bare value such as `Cherry MX Browns` without its control label.

### Keyboard stage

This is the largest surface in the product.

- Use a dark warm surface (`#181715` family) within a rounded card.
- Treat the board as a physical object: a case surround, individual keycap faces, restrained shadows, and press displacement.
- A pressed key moves subtly downward and its shadow compresses. Keep visual response synchronized with sound dispatch.
- Active modifier/lock states use an explicit marker plus contrast, not color alone.
- Virtual keyboard keys are semantic buttons with `aria-label` values such as `Press Enter`.
- Pointer down simulates keydown; pointer up/leave/cancel simulates keyup. Keyboard activation via focus and Enter/Space must work for virtual key buttons.

## Sound Browser

Use a modal dialog or side drawer so large library browsing does not crowd the workspace.

Required controls:

- Search input with clear label and live filtering.
- Category tabs/chips, including All and Favorites.
- Recently used section when data exists.
- Sound result cards/list rows with display name, category tags, a preview action, favorite action, and selected state.
- No-results state with a clear way to reset search/filters.
- Keyboard navigation, focus trap, Escape close, and return-focus behavior.

Ambient selection should use the same interaction pattern, with Nature, Animals, and Noise categories.

## Typing Test and Analytics

### Session lifecycle

1. A session starts on the first valid printable input to prevent an idle timer from running before the user types.
2. The expected prompt is a deterministic array/string and typed input is compared character-by-character.
3. Backspace corrects the input position according to the selected typing model. Begin with a simple, understandable corrected-error model.
4. Completion occurs when the prompt is finished or the configured duration reaches zero.
5. Persist a compact session record after completion.

### Metrics

Use only meaningful and correctly defined metrics:

- WPM: `(correct characters / 5) / elapsed minutes`.
- Accuracy: `correct inputs / total inputs * 100` with a zero-input guard.
- Errors: count of incorrect input attempts.
- Correct characters and total keystrokes as supporting details.
- Consistency: calculate only if enough timestamped samples exist; otherwise omit or label as unavailable.
- Best WPM and prior-session comparison from locally stored completed sessions.

Do not claim historical averages or improvement until actual local session data exists.

### Prompt content

Include several concise, neutral prompts in application data. Avoid external content requests and do not use placeholder lorem ipsum. Text must be compatible with all selected logical layouts or clearly treat the test as a keycode-based typing practice mode.

## Zen Mode

Zen mode is a dedicated full-screen overlay/state.

- Enter through an explicit `Zen mode` action.
- Request browser fullscreen only after a user gesture when available; still work when fullscreen is denied.
- Show the prompt at a generous readable size and retain only minimal WPM, accuracy, and optional elapsed time.
- Keep keyboard sound and ambient controls available in a small, dismissible control strip.
- Make the virtual keyboard optional; hide it by default on narrow screens and reveal it with a labelled action.
- Use a dark, calm presentation distinct from the normal cream workspace, while keeping the same warm visual language.
- Escape exits fullscreen/Zen mode; provide a visible `Exit Zen` button for touch users.
- Maintain focus management and honor reduced-motion preferences.

## Keyboard Event Inspector

Implement as a secondary view or expandable panel, not part of the default workspace.

Show the most recent event with:

- `key`
- `code`
- `location`
- `repeat`
- `ctrlKey`, `altKey`, `shiftKey`, and `metaKey`
- Event phase/type when useful

Format technical values in monospace text. Clearly state that OS-reserved shortcuts may not be observable by the browser.

## Visual System

Use `DESIGN.md` tokens as CSS custom properties rather than scattering hex values.

### Required visual language

- Canvas: warm cream `#faf9f5`.
- Primary action: coral `#cc785c`, reserved for selected primary actions and meaningful emphasis.
- Product surfaces: warm near-black `#181715` and elevated dark `#252320`.
- Card surfaces: cream tones with hairline borders; avoid gratuitous box shadows.
- Display face: use available serif fallback such as `Cormorant Garamond`, `EB Garamond`, or system serif with the required negative letter spacing.
- UI/body: Inter/system humanist sans.
- Technical data: JetBrains Mono/system monospace.

### Motion

- Key press transition: short and physical, not bouncy.
- Dialogs and Zen mode: subtle opacity/transform only.
- Respect `prefers-reduced-motion: reduce` by disabling nonessential transitions.
- Do not use gradients, glow effects, or decorative animation as a substitute for hierarchy.

## Responsive Rules

### Desktop: 1024px and above

- Header remains horizontal.
- Main workspace uses two upper panels and the keyboard stage below.
- Full keyboard can render at natural scale within a capped application width.

### Tablet: 768px to 1023px

- Preserve readable controls and stack/reflow the upper panels as needed.
- Prefer a TKL/75% visual keyboard when physical width cannot support full-size without tiny keys.
- Dialog lists may use a full-height drawer.

### Mobile: below 768px

- Use a compact header with clear application identity and Zen access.
- Stack typing and configuration panels.
- Render a deliberately simplified compact keyboard or horizontally scrollable keyboard stage with a visible scroll affordance. Do not shrink keycaps below a usable touch target.
- Use at least 44px touch targets where feasible.
- Keep search and audio controls full-width and easy to operate.
- Preserve a clear explanation that hardware-key interactions are detected when available, while virtual keys remain tappable.

## Accessibility Requirements

- Use semantic headings, buttons, labels, dialogs, and live regions where appropriate.
- Every icon-only control has an `aria-label`.
- Selected state must be communicated through text/ARIA in addition to color.
- All controls are reachable by keyboard with a clear focus style.
- Dialogs trap focus, close with Escape, and return focus to their trigger.
- Virtual keys have descriptive labels and do not prevent normal browser navigation outside the active simulator area.
- Avoid capturing all browser keyboard shortcuts. Ignore/refrain from preventing defaults for browser/OS shortcut combinations.
- Audio controls report mute/play state accessibly.
- Provide a reduced-motion implementation.
- Maintain sufficient contrast for cream and dark surfaces.

## SEO and Metadata

Update `Layout.astro` with:

- A specific title such as `Keyloom | Interactive Keyboard Simulator & Typing Lab`.
- A concise description mentioning keyboard simulator, typing test, keyboard sounds, and keyboard tester naturally.
- Canonical URL only when a deployment URL is known.
- Open Graph title and description.
- Semantic on-page heading and explanatory text visible without requiring script execution.

Avoid keyword stuffing.

## Persistence

Use versioned `localStorage` keys. Store only compact non-sensitive application data:

- Selected sound pack, ambient track, volumes, mute state.
- Selected layout, form factor, and keycap theme.
- Favorite and recent sound pack IDs.
- Zen preference if useful.
- A bounded list of completed session summaries, for example the newest 20 sessions.

Validate restored values against current manifest/data. Fall back safely when an asset pack is no longer present.

## Implementation Order

1. Replace starter metadata/layout/page and create global CSS tokens.
2. Add keyboard/layout/theme/prompt static data.
3. Build the media manifest/copy script and add it to project scripts.
4. Implement the application shell and responsive normal workspace.
5. Implement keyboard rendering, physical key event handling, pointer interactions, pressed/locked visual state.
6. Implement keyboard audio service and selected-pack UI using a small representative set first, then validate all generated manifest entries.
7. Implement ambient audio selection/playback/volume.
8. Implement typing session engine, live metrics, result state, and persistence.
9. Implement searchable sound and ambient dialogs with favorites and recents.
10. Implement Zen mode and event inspector.
11. Complete accessibility, responsive polish, empty/error states, and reduced-motion behavior.
12. Run validation and manual interaction checks.

## Verification Checklist

### Build quality

- `npm run build` succeeds.
- Run Astro type checking if configured/added.
- Generated manifest script succeeds from a clean checkout.
- No missing generated imports or unencoded asset paths.

### Keyboard interaction

- Physical keydown and keyup update matching virtual keys immediately.
- Repeated keyboard events do not create duplicate press state/audio spam.
- Pointer interactions produce visual and audio feedback.
- Modifier keys display correctly.
- Layout/form factor changes do not leave stale pressed keys.

### Audio

- No sound plays on initial page load.
- Keyboard and ambient volume are independent.
- Keyboard mute affects only keyboard sounds.
- Ambient play/pause works, loops, and cleanly changes tracks.
- Preview works for representative packs across each mapping style.
- A pack with missing mapping files safely falls back to an actual sample.
- Search and selection work across the full 42-pack library.

### Typing and analytics

- A session starts at first valid typed character.
- WPM, accuracy, errors, and elapsed time calculate correctly.
- Restart clears active metrics.
- Completion stores a session and displays only data actually available.
- Previous-session comparison and best WPM remain correct after reload.

### Responsive and accessibility

- Check desktop, tablet, and narrow mobile widths.
- No unintended page-level horizontal overflow.
- Keyboard keys and controls remain legible/tappable.
- Complete the primary flow with keyboard navigation alone.
- Dialog focus management, Escape close, and visible focus are correct.
- Reduced-motion mode remains functional.
- Zen mode can be entered and exited without trapping the user.

## Reference Constraints

`THINGS/kbsim-master` may be studied for conceptual approaches such as per-key audio mapping, form factors, and virtual key synchronization. Do not copy its UI, legacy event handling, React/Redux architecture, or audio implementation directly.

Asset provenance for local sound files is not yet documented. Do not publish a claim of ownership or licensing until it has been verified.
