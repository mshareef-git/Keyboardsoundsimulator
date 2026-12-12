import { SOUND_PACKS, type SoundPack } from '../data/sound-packs.generated';
import { AMBIENT_TRACKS, type AmbientTrack } from '../data/ambient-tracks';
import type { AudioEngine } from './audio';
import { storage } from './storage';

type Item = SoundPack | AmbientTrack;

function color(item: Item) {
  const colors: Record<string, string> = {
    blue: '#3384ce',
    black: '#29292d',
    brown: '#b67656',
    red: '#e3172a',
    lavender: '#946bc2',
    banana: '#dfb64e',
    green: '#419869',
  };
  const match = item.name
    .toLowerCase()
    .split(' ')
    .find((word) => colors[word]);
  return match
    ? colors[match]
    : 'hsl(' + (Array.from(item.id).reduce((n, c) => n + c.charCodeAt(0), 0) % 360) + ' 44% 52%)';
}

export function bindLibrary(
  audio: AudioEngine,
  selectPack: (id: string) => void,
  refreshAmbient: () => void,
) {
  const dialog = document.querySelector<HTMLDialogElement>('#library')!;
  const get = <T extends HTMLElement = HTMLElement>(selector: string) => dialog.querySelector<T>(selector)!;
  const search = get<HTMLInputElement>('#sound-search-input');
  const list = get('#library-list');
  const footer = get('footer');
  const slider = get<HTMLInputElement>('#scroll-sounds');
  function updateScroll() {
    const extent = list.scrollHeight - list.clientHeight;
    slider.hidden = extent <= 0;
    slider.value = extent > 0 ? String(Math.round((1000 * list.scrollTop) / extent)) : '0';
  }
  slider.oninput = () =>
    (list.scrollTop = (slider.valueAsNumber * (list.scrollHeight - list.clientHeight)) / 1000);
  list.onscroll = updateScroll;
  new ResizeObserver(updateScroll).observe(list);
  list.addEventListener(
    'wheel',
    (event) => {
      // Boost coarse wheel notches while leaving trackpad and touch inertia native.
      if (event.ctrlKey || !event.cancelable || event.deltaMode !== 0 || Math.abs(event.deltaY) < 90) return;
      event.preventDefault();
      list.scrollTop += event.deltaY * 1.65;
    },
    { passive: false },
  );
  const filters = dialog.querySelectorAll<HTMLButtonElement>('[data-category]');
  let ambient = false;
  let category = 'All';
  let descending = false;
  let current: Item;
  let previewTimer: number;

  const detail = (item: Item) =>
    'tags' in item
      ? item.category.endsWith(' keys')
        ? item.category + ' · ' + item.audioCount + (item.audioCount === 1 ? ' sample' : ' samples')
        : item.tags[0]
      : item.category;
  const playing = (item: Item) =>
    ambient && audio.isAmbientActive() && audio.getCurrentAmbientTrack()?.id === item.id;
  const selected = () => (ambient ? audio.getCurrentAmbientTrack() : audio.getCurrentSoundPack());

  function showCurrent() {
    get('#preview-current').setAttribute(
      'aria-label',
      (playing(current) ? 'Stop ' : 'Preview ') + current.name,
    );
    get('footer strong').textContent = current.name;
    get('footer small').textContent = detail(current);
    get('#preview-current').setAttribute('aria-pressed', String(playing(current)));
    footer.classList.toggle('auditioning', playing(current));
  }

  function render() {
    const items: Item[] = ambient ? AMBIENT_TRACKS : SOUND_PACKS;
    const query = search.value.trim().toLowerCase();
    const matches = items
      .filter((item) => {
        if (category !== 'All' && item.category !== category) return false;
        return [item.name, item.category, item.description, ...('tags' in item ? item.tags : [])]
          .join(' ')
          .toLowerCase()
          .includes(query);
      })
      .sort((a, b) => a.name.localeCompare(b.name) * (descending ? -1 : 1));
    filters.forEach((btn) => {
      const active = btn.dataset.category === category;
      btn.setAttribute('aria-pressed', String(active));
      if (active) get('h3').textContent = btn.textContent;
    });
    const rows = document.createDocumentFragment();
    for (const item of matches) {
      const row = get<HTMLTemplateElement>('#library-row').content.cloneNode(true) as DocumentFragment;
      row.querySelector('i')!.style.background = color(item);
      row.querySelector('.choose span span')!.textContent = item.name;
      row.querySelector('small')!.textContent = detail(item);
      row.querySelectorAll('button').forEach((btn) => {
        btn.dataset.id = item.id;
        const preview = !btn.classList.contains('apply');
        btn.setAttribute(
          'aria-label',
          (preview ? (playing(item) ? 'Stop ' : 'Preview ') : 'Use ') + item.name,
        );
        btn.setAttribute('aria-pressed', String(preview ? playing(item) : item.id === selected()?.id));
      });
      rows.append(row);
    }
    list.replaceChildren(rows);
    if (!matches.length) list.textContent = 'No sounds match this search.';
    updateScroll();
    showCurrent();
  }

  function preview(item: Item) {
    current = item;
    if (ambient) {
      const play = !playing(item);
      if (play) {
        if (selected()?.id !== item.id) audio.setAmbientTrack(item.id);
        if (!audio.isAmbientActive()) audio.playAmbient();
      } else audio.stopAmbient();
      storage.update({ ambientTrackId: item.id, ambientPlaying: play });
      refreshAmbient();
      list.querySelectorAll<HTMLButtonElement>('button').forEach((btn) => {
        const active = btn.dataset.id === item.id;
        const apply = btn.classList.contains('apply');
        btn.setAttribute('aria-pressed', String(active && (apply || play)));
        if (!apply)
          btn.setAttribute(
            'aria-label',
            (active && play ? 'Stop ' : 'Preview ') +
              btn.closest('.sound-row')!.querySelector('.choose span span')!.textContent,
          );
      });
      showCurrent();
    } else {
      audio.playSinglePreviewClick(item.id);
      showCurrent();
      clearTimeout(previewTimer);
      footer.classList.add('auditioning');
      previewTimer = window.setTimeout(() => footer.classList.remove('auditioning'), 500);
    }
  }

  list.onclick = (e) => {
    const target = e.target as Element;
    const btn = target.closest('button') || target.closest('.sound-row')?.querySelector('button');
    if (!btn) return;
    const item = (ambient ? AMBIENT_TRACKS : SOUND_PACKS).find((p) => p.id === btn.dataset.id)!;
    if (!btn.classList.contains('apply')) {
      preview(item);
      return;
    }
    if (ambient) {
      if (!playing(item)) preview(item);
    } else {
      selectPack(item.id);
      audio.playSinglePreviewClick(item.id);
    }
    dialog.close();
  };
  filters.forEach(
    (btn) =>
      (btn.onclick = () => {
        category = btn.dataset.category!;
        list.scrollTop = 0;
        render();
      }),
  );
  get('#preview-current').onclick = () => preview(current);
  get('#show-search').onclick = () => {
    search.hidden = !search.hidden;
    if (search.hidden) {
      search.value = '';
      render();
    } else search.focus();
  };
  search.oninput = () => {
    list.scrollTop = 0;
    render();
  };
  get('#sort-library').onclick = () => {
    descending = !descending;
    get('#sort-library').setAttribute('aria-label', descending ? 'Sort ascending' : 'Sort descending');
    get('#sort-library').style.transform = descending ? 'rotate(180deg)' : '';
    list.scrollTop = 0;
    render();
  };
  get('#close-library').onclick = () => dialog.close();
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close();
  };
  dialog.onclose = () => {
    clearTimeout(previewTimer);
    list.replaceChildren();
  };
  return (kind: 'sound' | 'ambient') => {
    ambient = kind === 'ambient';
    dialog.dataset.kind = kind;
    get('h2').textContent = ambient ? 'Ambience' : 'Sounds';
    search.value = '';
    search.hidden = true;
    category = 'All';
    current = selected() || AMBIENT_TRACKS[0];
    if (!dialog.open) dialog.showModal();
    get('nav').scrollTo(0, 0);
    render();
    list.scrollTop = 0;
  };
}
