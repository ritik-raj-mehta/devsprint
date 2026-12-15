import type { DateFormatOption, TimeFormatOption } from '@/types';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SHORT_DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function isValidISODate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function parseDateParts(dateStr: string): { year: number; month: number; day: number } {
  const [year, month, day] = dateStr.split('-').map(Number);
  return { year, month, day };
}

export function toUTCDate(dateStr: string): Date {
  const { year, month, day } = parseDateParts(dateStr);
  return new Date(Date.UTC(year, month - 1, day));
}

export function formatUTCDateToISO(dt: Date): string {
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToDateStr(dateStr: string, days: number): string {
  const dt = toUTCDate(dateStr);
  dt.setUTCDate(dt.getUTCDate() + days);
  return formatUTCDateToISO(dt);
}

export function diffCalendarDays(fromDateStr: string, toDateStr: string): number {
  const fromMs = toUTCDate(fromDateStr).getTime();
  const toMs = toUTCDate(toDateStr).getTime();
  return Math.round((toMs - fromMs) / 86_400_000);
}

export function getDayOfWeekIndex(dateStr: string): number {
  return toUTCDate(dateStr).getUTCDay();
}

export function getDayOfWeekName(dateStr: string, short = false): string {
  const idx = getDayOfWeekIndex(dateStr);
  return short ? SHORT_DAY_NAMES[idx] : DAY_NAMES[idx];
}

export function isWeekendDate(dateStr: string): boolean {
  const day = getDayOfWeekIndex(dateStr);
  return day === 0 || day === 6;
}

export function formatTimestampInTimezone(
  dateInput: Date | string,
  timezone = 'Asia/Kolkata'
): string {
  const dt = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(dt.getTime())) return '';
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const parts = formatter.formatToParts(dt);
    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;
    if (year && month && day) {
      return `${year}-${month}-${day}`;
    }
  } catch {
    // Fallback to local browser date if timezone string is invalid
  }
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayInTimezone(timezone = 'Asia/Kolkata'): string {
  return formatTimestampInTimezone(new Date(), timezone);
}

export function formatDateDisplay(
  dateStr: string | null | undefined,
  format: DateFormatOption = 'DD-MM-YYYY'
): string {
  if (!dateStr || !isValidISODate(dateStr)) return '—';
  const [y, m, d] = dateStr.split('-');
  if (format === 'MM-DD-YYYY') return `${m}-${d}-${y}`;
  if (format === 'YYYY-MM-DD') return `${y}-${m}-${d}`;
  return `${d}-${m}-${y}`;
}

export function formatReadableDate(dateStr: string): string {
  if (!isValidISODate(dateStr)) return dateStr;
  const { year, month, day } = parseDateParts(dateStr);
  const dow = getDayOfWeekName(dateStr, true);
  return `${dow}, ${day} ${MONTH_NAMES[month - 1].slice(0, 3)} ${year}`;
}

export function formatTimeDisplay(
  hhmm: string,
  timeFormat: TimeFormatOption = '12h'
): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  if (timeFormat === '24h') {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatMinutesToHours(minutes: number): string {
  if (minutes <= 0) return '0m';
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function formatStopwatch(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getMonthCalendarCells(year: number, monthIndex0: number): {
  date: string;
  inCurrentMonth: boolean;
}[] {
  const firstDay = new Date(Date.UTC(year, monthIndex0, 1));
  const startDow = firstDay.getUTCDay(); // 0=Sun..6=Sat
  // Monday-first grid: Mon=0 .. Sun=6
  const leading = startDow === 0 ? 6 : startDow - 1;
  const gridStart = new Date(Date.UTC(year, monthIndex0, 1 - leading));
  const cells: { date: string; inCurrentMonth: boolean }[] = [];
  for (let i = 0; i < 42; i++) {
    const dt = new Date(gridStart.getTime() + i * 86_400_000);
    cells.push({
      date: formatUTCDateToISO(dt),
      inCurrentMonth: dt.getUTCMonth() === monthIndex0,
    });
  }
  return cells;
}

export function getWeekDatesContaining(dateStr: string): string[] {
  const dow = getDayOfWeekIndex(dateStr); // 0=Sun
  const offsetFromMonday = dow === 0 ? -6 : 1 - dow;
  const monday = addDaysToDateStr(dateStr, offsetFromMonday);
  return Array.from({ length: 7 }, (_, i) => addDaysToDateStr(monday, i));
}
