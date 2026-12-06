export function localDate(year: number, month: number, day: number): Date {
  const date = new Date(2000, 0, 1);
  date.setFullYear(year, month, day);
  return date;
}

export function parseISODate(value: unknown): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(String(value ?? ''));
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = localDate(year, month, day);
  return date.getFullYear() === year && date.getMonth() === month && date.getDate() === day ? date : null;
}

export function toISODate(date: Date): string {
  return `${String(date.getFullYear()).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function addDays(date: Date, days: number): Date { return localDate(date.getFullYear(), date.getMonth(), date.getDate() + days); }
export function addMonths(date: Date, months: number): Date { return localDate(date.getFullYear(), date.getMonth() + months, 1); }

export function addCalendarMonths(date: Date, amount: number): Date {
  const first = addMonths(date, amount);
  const lastDay = addDays(addMonths(first, 1), -1).getDate();
  return localDate(first.getFullYear(), first.getMonth(), Math.min(date.getDate(), lastDay));
}

export function calendarDays(view: Date, weekStart: 0 | 1): Date[] {
  const first = addMonths(view, 0);
  const start = addDays(first, -((first.getDay() - weekStart + 7) % 7));
  return Array.from({ length: 42 }, (_, index) => addDays(start, index));
}

export function toISOWeek(date: Date): string {
  const utc = new Date(0);
  utc.setUTCFullYear(date.getFullYear(), date.getMonth(), date.getDate());
  utc.setUTCDate(utc.getUTCDate() + 3 - (utc.getUTCDay() + 6) % 7);
  const year = utc.getUTCFullYear();
  const first = new Date(0);
  first.setUTCFullYear(year, 0, 1);
  const week = 1 + Math.floor((+utc - +first) / (7 * 86400000));
  return `${String(year).padStart(4, '0')}-W${String(week).padStart(2, '0')}`;
}

export function parseISOWeek(value: string): Date | null {
  const match = /^(\d{4})-W(\d{2})$/u.exec(value);
  if (!match) return null;
  const fourth = localDate(Number(match[1]), 0, 4);
  const monday = addDays(fourth, -((fourth.getDay() + 6) % 7) + (Number(match[2]) - 1) * 7);
  return toISOWeek(monday) === value ? monday : null;
}
