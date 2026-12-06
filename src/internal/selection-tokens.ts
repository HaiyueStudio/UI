export const HY_TOKEN_SEPARATORS = [',', '，', ';', '；', '\r\n', '\n', '\r'];

export function readTokenSeparators(host: HTMLElement, fallback: readonly string[] = []): string[] {
  const raw = host.getAttribute('token-separators');
  if (raw === null) return [...fallback];
  if (!raw) return [...HY_TOKEN_SEPARATORS];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) return [...new Set(parsed.filter((value): value is string => typeof value === 'string' && !!value))];
  } catch { /* A literal separator is valid too. */ }
  return [raw];
}

export function splitTokens(text: string, separators: readonly string[]): string[] {
  if (!separators.length) return [text];
  const pattern = [...separators].sort((a, b) => b.length - a.length)
    .map(separator => separator.replace(/[.*+?^$(){}|\[\]\\]/gu, '\\$&')).join('|');
  return text.split(new RegExp(pattern, 'u'));
}

export function matchToken<T extends { value: string; label: string }>(items: readonly T[], token: string): T | null | undefined {
  const exact = items.find(item => item.value === token);
  if (exact) return exact;
  const label = token.toLocaleLowerCase();
  const matches = items.filter(item => item.label.trim().toLocaleLowerCase() === label);
  return matches.length > 1 ? null : matches[0];
}
