/** Replay properties assigned to a custom element before its definition loaded. */
export function upgradeProperties<T extends HTMLElement>(element: T, ...keys: (keyof T)[]): void {
  for (const key of keys) {
    if (!Object.hasOwn(element, key)) continue;
    const value = element[key];
    if (Reflect.deleteProperty(element, key)) element[key] = value;
  }
}
