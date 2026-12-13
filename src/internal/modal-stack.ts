// Shared by standard modals and image viewers without importing either component.
const locks = new WeakMap<Document, { stack: Set<HTMLElement>; value: string; priority: string }>();

/** The top dialog owns history handling until its exit transition completes. */
export function topModal(document: Document): HTMLElement | undefined {
  return [...(locks.get(document)?.stack ?? [])].at(-1);
}

export function enterModal(host: HTMLElement): () => void {
  const document = host.ownerDocument;
  const style = document.documentElement.style;
  let state = locks.get(document);
  if (!state) {
    state = { stack: new Set(), value: style.getPropertyValue('overflow'), priority: style.getPropertyPriority('overflow') };
    locks.set(document, state);
  }
  state.stack.add(host);
  style.setProperty('overflow', 'hidden');
  return () => {
    if (!state.stack.delete(host) || state.stack.size) return;
    locks.delete(document);
    // Do not overwrite application changes made while the modal was open.
    if (style.getPropertyValue('overflow') !== 'hidden' || style.getPropertyPriority('overflow')) return;
    if (state.value) style.setProperty('overflow', state.value, state.priority);
    else style.removeProperty('overflow');
  };
}
