export const HY_STATISTIC_STYLES = `
  :host {
    display: inline-grid; gap: var(--hy-space-2, 4px); min-inline-size: 0;
    color: var(--hy-text-color, #eef3ff); font: var(--hy-font-size-sm, 12px)/1.4 var(--hy-font-family, system-ui, sans-serif);
  }
  :host([hidden]) { display: none; }
  [part="label"] { color: var(--hy-secondary-text-color, #aebbd0); }
  [part="content"] { display: flex; align-items: baseline; flex-wrap: wrap; gap: var(--hy-space-2, 4px); }
  [part="value"] { font-size: var(--hy-statistic-font-size, 1.65em); font-weight: var(--hy-font-weight-semibold, 600); font-variant-numeric: tabular-nums; }
`;

export function buildStatistic(host: HTMLElement, value: HTMLElement): Record<'label' | 'prefix' | 'suffix', HTMLSlotElement> {
  const document = host.ownerDocument;
  const style = document.createElement('style'); style.textContent = HY_STATISTIC_STYLES;
  const slots = {} as Record<'label' | 'prefix' | 'suffix', HTMLSlotElement>;
  for (const name of ['label', 'prefix', 'suffix'] as const) {
    const slot = document.createElement('slot'); slot.name = name; slot.part.add(name); slots[name] = slot;
  }
  const content = document.createElement('div'); content.part.add('content');
  value.part.add('value'); content.append(slots.prefix, value, slots.suffix);
  host.attachShadow({ mode: 'open' }).append(style, slots.label, content);
  return slots;
}
