// Shared by standard modals and image viewers without importing either component.
type Axis = { property: string; value: string; priority: string };
const locks = new WeakMap<Document, { stack: Set<HTMLElement>; axes: Axis[] }>();

/** The top dialog owns history handling until its exit transition completes. */
export function topModal(document: Document): HTMLElement | undefined {
  return [...(locks.get(document)?.stack ?? [])].at(-1);
}

export function enterModal(host: HTMLElement): () => void {
  const document = host.ownerDocument;
  const style = document.documentElement.style;
  let state = locks.get(document);
  if (!state) {
    // The shorthand is empty for a single axis or mixed priorities.
    const axes = ['overflow-x', 'overflow-y'].map(property => ({
      property, value: style.getPropertyValue(property), priority: style.getPropertyPriority(property),
    }));
    state = { stack: new Set(), axes };
    locks.set(document, state);
    style.setProperty('overflow', 'hidden');
  }
  state.stack.add(host);
  return () => {
    if (!state.stack.delete(host) || state.stack.size) return;
    locks.delete(document);
    // Do not overwrite application changes made while the modal was open.
    for (const { property, value, priority } of state.axes) {
      if (style.getPropertyValue(property) !== 'hidden' || style.getPropertyPriority(property)) continue;
      if (value) style.setProperty(property, value, priority);
      else style.removeProperty(property);
    }
  };
}
