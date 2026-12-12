import { KEY_PRESETS, KEYBOARD_CASE_COLORS, parseKLELayout } from '../data/keyboards';
import { storage } from './storage';
import type { KeyboardRenderer } from './keyboard';

function thumbnail(canvas: HTMLCanvasElement, preset: (typeof KEY_PRESETS)[number], finish: string) {
  canvas.style.background = finish;
  if (canvas.dataset.preset === preset.id) return;
  const layout = parseKLELayout(preset.id, preset.name, preset.kle);
  const unit = 14;
  canvas.width = Math.round(layout.keyboardWidth * unit);
  canvas.height = Math.round(layout.keyboardHeight * unit);
  const ctx = canvas.getContext('2d')!;
  for (const key of layout.keys) {
    ctx.fillStyle = key.keytopcolor;
    ctx.beginPath();
    ctx.roundRect(key.x * unit + 1, key.y * unit + 1, key.width * unit - 2, key.height * unit - 2, 2);
    ctx.fill();
    ctx.strokeStyle = '#0003';
    ctx.stroke();
  }
  canvas.dataset.preset = preset.id;
}

export function refreshPreset() {
  const prefs = storage.getPreferences();
  const preset = KEY_PRESETS.find((p) => p.id === prefs.keyboardPresetId) || KEY_PRESETS[0];
  const finish = KEYBOARD_CASE_COLORS.find((c) => c.id === prefs.caseColorId) || KEYBOARD_CASE_COLORS[0];
  const [name, detail] = preset.name.split(' (');
  document.getElementById('preset-title')!.textContent = name;
  document.getElementById('preset-detail')!.textContent = detail?.replace(')', '') || preset.category;
  document.getElementById('finish-color')!.style.background = finish.background;
  document.getElementById('select-case-color')!.title = finish.name;
  document.getElementById('select-case-color')!.setAttribute('aria-label', 'Case finish, ' + finish.name);
  document.getElementById('select-preset')!.setAttribute('aria-label', 'Keyboard layout, ' + preset.name);
  thumbnail(document.querySelector<HTMLCanvasElement>('#select-preset canvas')!, preset, finish.background);
}

export function bindLayoutPicker(keyboard: KeyboardRenderer) {
  const dialog = document.querySelector<HTMLDialogElement>('#keyboard-options')!;
  function open(mode: 'layout' | 'finish') {
    const prefs = storage.getPreferences();
    const finish = KEYBOARD_CASE_COLORS.find((c) => c.id === prefs.caseColorId) || KEYBOARD_CASE_COLORS[0];
    dialog.dataset.mode = mode;
    dialog.querySelector('h2')!.textContent = mode === 'layout' ? 'Keyboard layout' : 'Case finish';
    const options = dialog.querySelectorAll<HTMLButtonElement>('[data-' + mode + ']');
    options.forEach((button) => {
      const id = button.dataset[mode];
      const selected = mode === 'layout' ? prefs.keyboardPresetId : finish.id;
      button.setAttribute('aria-pressed', String(id === selected));
      if (mode === 'layout') {
        const preset = KEY_PRESETS.find((p) => p.id === id)!;
        thumbnail(button.querySelector('canvas')!, preset, finish.background);
      }
    });
    dialog.showModal();
    dialog.querySelector<HTMLButtonElement>('[data-' + mode + '][aria-pressed=true]')?.focus();
  }
  document.getElementById('select-preset')!.onclick = () => open('layout');
  document.getElementById('select-case-color')!.onclick = () => open('finish');
  dialog.onclick = (event) => {
    const button = (event.target as HTMLElement).closest('button');
    if (event.target === dialog || button?.id === 'close-options') dialog.close();
    if (!button) return;
    const { layout, finish } = button.dataset;
    if (layout) {
      keyboard.setPreset(layout);
      storage.update({ keyboardPresetId: layout });
    } else if (finish) {
      keyboard.setCaseColor(finish);
      storage.update({ caseColorId: finish });
    } else return;
    refreshPreset();
    dialog.close();
  };
  dialog.onkeydown = (event) => {
    if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
    const options = Array.from(
      dialog.querySelectorAll<HTMLButtonElement>('[data-' + dialog.dataset.mode + ']'),
    );
    const index = options.indexOf(document.activeElement as HTMLButtonElement);
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? options.length - 1
          : index + (event.key === 'ArrowUp' ? -1 : 1);
    options[(next + options.length) % options.length].focus();
    event.preventDefault();
  };
}
