export function readVisibleTagCount(host: HTMLElement): number {
  const raw = host.getAttribute('visible-tag-count');
  return raw !== null && /^\d+$/u.test(raw) ? Number(raw) : Infinity;
}

export function foldTags(tags: HTMLElement[], limit: number, expanded: boolean, toggle: (open: boolean) => void): HTMLElement[] {
  if (limit >= tags.length) return tags;
  const details = document.createElement('details');
  details.part.add('tag-overflow');
  const trigger = document.createElement('summary');
  trigger.part.add('tag-overflow-trigger');
  trigger.textContent = `+${tags.length - limit}`;
  const list = document.createElement('div');
  list.part.add('overflow-tags');
  list.append(...tags.slice(limit));
  details.open = expanded;
  details.addEventListener('toggle', () => { if (details.isConnected) toggle(details.open); });
  details.append(trigger, list);
  return [...tags.slice(0, limit), details];
}
