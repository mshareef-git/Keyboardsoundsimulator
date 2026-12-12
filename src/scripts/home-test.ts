export {};
const switches = document.querySelectorAll<HTMLButtonElement>('[data-key-sample]');
const loops = document.querySelectorAll<HTMLButtonElement>('[data-loop]');
const test = document.querySelector<HTMLTextAreaElement>('#test-text')!;
const status = document.getElementById('audio-notice')!;
let selected = document.querySelector<HTMLButtonElement>('[data-key-sample][aria-pressed=true]')!;
const ambient = new Audio();
ambient.loop = true;
ambient.volume = 0.35;
const voices = Array.from({ length: 5 }, () => new Audio());
let voice = 0;
function tap(space = false) {
  const key = voices[voice++ % voices.length];
  const src = space ? selected.dataset.space : selected.dataset.keySample;
  if (key.getAttribute('src') !== src) key.src = src || selected.dataset.keySample!;
  key.currentTime = 0;
  key.play().catch((err) => {
    if (err.name !== 'AbortError') status.textContent = 'Unable to play this key. Try another switch.';
  });
}
switches.forEach(
  (button) =>
    (button.onclick = () => {
      selected = button;
      switches.forEach((other) => other.setAttribute('aria-pressed', String(button === other)));
      document.querySelector<HTMLAnchorElement>('#use-switch')!.href = '/?sound=' + button.dataset.id;
      status.textContent = '';
      tap();
      test.focus({ preventScroll: true });
    }),
);
test.oninput = (event) => tap((event as InputEvent).data === ' ');
loops.forEach(
  (button) =>
    (button.onclick = () => {
      if (window.matchMedia('(pointer:fine)').matches) test.focus({ preventScroll: true });
      const start = button.getAttribute('aria-pressed') !== 'true';
      loops.forEach((other) => other.setAttribute('aria-pressed', String(start && button === other)));
      ambient.pause();
      status.textContent = '';
      if (!start) return;
      ambient.src = button.dataset.loop!;
      ambient.play().catch((err) => {
        if (err.name === 'AbortError') return;
        button.setAttribute('aria-pressed', 'false');
        status.textContent = 'Unable to play this loop. Try another background sound.';
      });
    }),
);
window.addEventListener('pagehide', () => {
  ambient.pause();
  loops.forEach((button) => button.setAttribute('aria-pressed', 'false'));
});
