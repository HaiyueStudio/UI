/**
 * WebKit can drop a click inside a scaled frame, as can Chromium after a pinch.
 * Activate on touchend only for a confirmed tap, suppressing the duplicate click.
 * Mouse, keyboard and assistive technology still use the native click handler.
 */
export function bindButtonTap(container: HTMLElement): () => void {
  let session: AbortController | undefined;
  const cancel = () => { session?.abort(); session = undefined; };
  container.addEventListener('touchstart', event => {
    cancel();
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    const start = event.touches[0];
    if (event.defaultPrevented || event.touches.length !== 1 || !start || !button || button.disabled || !container.contains(button)) return;
    session = new AbortController();
    const { signal } = session;
    const view = container.ownerDocument.defaultView;
    const matches = (touch: Touch | undefined) => !!touch && touch.identifier === start.identifier &&
      Math.hypot(touch.clientX - start.clientX, touch.clientY - start.clientY) < 8;
    view?.addEventListener('touchstart', cancel, { signal, capture: true, passive: true });
    view?.addEventListener('blur', cancel, { signal });
    container.addEventListener('touchmove', move => {
      if (move.touches.length !== 1 || !matches(move.touches[0])) cancel();
    }, { signal, passive: true });
    container.addEventListener('contextmenu', cancel, { signal });
    container.addEventListener('touchcancel', cancel, { signal, passive: true });
    container.addEventListener('touchend', end => {
      cancel();
      if (!end.cancelable || end.defaultPrevented || end.touches.length || !matches(end.changedTouches[0]) ||
          !button.isConnected || button.disabled || button.hidden) return;
      end.preventDefault();
      button.click();
    }, { signal, passive: false });
  }, { passive: true });
  return cancel;
}
