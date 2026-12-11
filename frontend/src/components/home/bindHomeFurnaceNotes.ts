type FurnaceEntry = { card: HTMLElement; title: HTMLAnchorElement; note: HTMLElement };

export function bindHomeFurnaceNotes(grid: HTMLElement) {
  const controller = new AbortController();
  const options = { signal: controller.signal };
  let active: FurnaceEntry | undefined;
  let touched: FurnaceEntry | undefined;
  let input = 'keyboard';
  let hoverTimer = 0;
  let closeTimer = 0;
  let frame = 0;

  function close() {
    window.clearTimeout(hoverTimer);
    window.clearTimeout(closeTimer);
    active?.card.removeAttribute('data-note-open');
    active?.card.removeAttribute('data-note-above');
    active = undefined;
    touched = undefined;
  }

  function position() {
    frame = 0;
    if (!active) return;
    const bounds = active.title.getBoundingClientRect();
    if (bounds.bottom <= 0 || bounds.top >= window.innerHeight) {
      close();
      return;
    }
    const below = window.innerHeight - bounds.bottom;
    active.card.toggleAttribute('data-note-above', below < active.note.offsetHeight + 9 && bounds.top > below);
  }

  function show(entry: FurnaceEntry) {
    if (entry !== active) close();
    window.clearTimeout(closeTimer);
    active = entry;
    entry.card.setAttribute('data-note-open', '');
    position();
  }

  function queuePosition() {
    if (active && !frame) frame = window.requestAnimationFrame(position);
  }

  function hovering(event: PointerEvent) {
    return event.pointerType === 'mouse' || (event.pointerType === 'pen' && event.buttons === 0);
  }

  for (const card of grid.querySelectorAll<HTMLElement>('[data-furnace-item]')) {
    const title = card.querySelector<HTMLAnchorElement>('a[aria-describedby]');
    const note = card.querySelector<HTMLElement>('[role="tooltip"]');
    if (!title || !note) continue;
    const entry = { card, title, note };

    function leave(event: PointerEvent) {
      if (!hovering(event)) return;
      window.clearTimeout(hoverTimer);
      if (active !== entry) return;
      window.clearTimeout(closeTimer);
      closeTimer = window.setTimeout(() => {
        if (active === entry && touched !== entry && !(input === 'keyboard' && document.activeElement === title)) close();
      }, 140);
    }

    title.addEventListener('pointerenter', event => {
      if (!hovering(event)) return;
      window.clearTimeout(closeTimer);
      if (active === entry) return;
      close();
      hoverTimer = window.setTimeout(() => {
        if (title.matches(':hover')) show(entry);
      }, 300);
    }, options);
    title.addEventListener('pointerleave', leave, options);
    note.addEventListener('pointerenter', () => window.clearTimeout(closeTimer), options);
    note.addEventListener('pointerleave', leave, options);
    title.addEventListener('focus', () => { if (input === 'keyboard') show(entry); }, options);
    title.addEventListener('blur', () => {
      if (active === entry && (input === 'keyboard' || (!title.matches(':hover') && !note.matches(':hover')))) close();
    }, options);
    title.addEventListener('click', event => {
      if (event.detail === 0 || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      if ((input === 'touch' || input === 'pen') && touched !== entry) {
        event.preventDefault();
        show(entry);
        touched = entry;
      }
    }, options);
  }

  document.addEventListener('pointerdown', event => {
    input = event.pointerType;
    if (active && event.target instanceof Node && !active.title.contains(event.target) && !active.note.contains(event.target)) close();
  }, { ...options, capture: true });
  document.addEventListener('keydown', event => {
    input = 'keyboard';
    if (event.key === 'Escape') close();
  }, options);
  window.addEventListener('resize', queuePosition, options);
  window.addEventListener('scroll', queuePosition, { ...options, passive: true });
  window.addEventListener('pageshow', event => { if (event.persisted) close(); }, options);

  return () => {
    controller.abort();
    window.cancelAnimationFrame(frame);
    close();
  };
}
