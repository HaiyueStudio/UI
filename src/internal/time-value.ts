export interface TimeParts { hour: number; minute: number; second: number; }

export function parseTime(value: unknown): TimeParts | null {
  const match = /^(\d{2}):(\d{2})(?::(\d{2}))?$/u.exec(String(value ?? ''));
  if (!match) return null;
  const hour = Number(match[1]); const minute = Number(match[2]); const second = Number(match[3] ?? 0);
  return hour < 24 && minute < 60 && second < 60 ? { hour, minute, second } : null;
}

export function pad(value: number): string { return String(value).padStart(2, '0'); }

export function formatTime(parts: TimeParts, showSeconds: boolean): string {
  return `${pad(parts.hour)}:${pad(parts.minute)}${showSeconds ? `:${pad(parts.second)}` : ''}`;
}

export function timeNumber(parts: TimeParts): number { return parts.hour * 3600 + parts.minute * 60 + parts.second; }
