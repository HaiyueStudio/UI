export function syncLayoutLength(host: HTMLElement, attribute: string, property = attribute): void {
  const raw = host.getAttribute(attribute)?.trim();
  const value = raw && /^\d+(?:\.\d+)?$/u.test(raw) ? raw + 'px' : raw;
  const token = `--_hy-layout-${attribute}`;
  if (value && CSS.supports(property, value)) host.style.setProperty(token, value);
  else host.style.removeProperty(token);
}
