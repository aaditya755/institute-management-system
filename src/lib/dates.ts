/**
 * The institute works in one time zone, but the server (UTC on Vercel) and the
 * browser may not. Calendar dates such as attendance days, exam dates and due
 * dates are stored as midnight UTC, and "today" is always the institute's today.
 */
export const INSTITUTE_TIME_ZONE = process.env.NEXT_PUBLIC_TIME_ZONE || "Asia/Kolkata";

const DAY_MS = 24 * 60 * 60 * 1000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEK_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** The calendar date (YYYY-MM-DD) of a moment, as seen at the institute. */
export function toDateKey(date: Date | string = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: INSTITUTE_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(date));
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Turns YYYY-MM-DD into the value stored in the database. */
export function fromDateKey(key: string) {
  return new Date(`${key}T00:00:00.000Z`);
}

export function isDateKey(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = fromDateKey(value);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function today() {
  return fromDateKey(toDateKey());
}

export function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * DAY_MS);
}

/** Whole days from today until the date. Negative when the date has passed. */
export function daysUntil(date: Date | string) {
  return Math.round((fromDateKey(toDateKey(date)).getTime() - today().getTime()) / DAY_MS);
}

/** First day of a month (1-12) and first day of the month after it. */
export function monthRange(year: number, month: number) {
  return { start: new Date(Date.UTC(year, month - 1, 1)), end: new Date(Date.UTC(year, month, 1)) };
}

/** The month `offset` months away from the current one. */
export function relativeMonth(offset = 0) {
  const now = today();
  const { start, end } = monthRange(now.getUTCFullYear(), now.getUTCMonth() + 1 + offset);
  return { start, end, label: MONTHS[start.getUTCMonth()] };
}

export function formatDateKey(key: string) {
  const [year, month, day] = key.split("-");
  return `${day} ${MONTHS[Number(month) - 1]} ${year}`;
}

export function todayWeekDay() {
  return WEEK_DAYS[today().getUTCDay()];
}

export function currentHour() {
  return Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: INSTITUTE_TIME_ZONE,
      hour: "2-digit",
      hourCycle: "h23",
    }).format(new Date()),
  );
}
