const sample = new Audio();
let active: HTMLButtonElement | undefined;
function reset() {
  active?.classList.remove('listening');
}
sample.onended = sample.onerror = reset;
document.querySelectorAll<HTMLButtonElement>('[data-sample]').forEach((button) => {
  button.onclick = () => {
    reset();
    active = button;
    button.classList.add('listening');
    sample.src = button.dataset.sample!;
    sample.play().catch(reset);
  };
});
