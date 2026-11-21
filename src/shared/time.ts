const pad = (value: number): string => String(value).padStart(2, "0");

export const defaultDrawingName = (date: Date = new Date()): string =>
  `Untitled ${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
  `${pad(date.getHours())}:${pad(date.getMinutes())}`;

const UNITS: ReadonlyArray<readonly [Intl.RelativeTimeFormatUnit, number]> = [
  ["year", 365 * 24 * 3600 * 1000],
  ["month", 30 * 24 * 3600 * 1000],
  ["day", 24 * 3600 * 1000],
  ["hour", 3600 * 1000],
  ["minute", 60 * 1000],
];

export const formatRelativeTime = (timestamp: number, now: number = Date.now()): string => {
  const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  const delta = timestamp - now;
  for (const [unit, size] of UNITS) {
    if (Math.abs(delta) >= size) return formatter.format(Math.round(delta / size), unit);
  }
  return "just now";
};

const DAY_MS = 24 * 60 * 60 * 1000;

export const daysUntilPurge = (
  deletedAt: number,
  retentionMs: number,
  now: number = Date.now(),
): number => Math.max(0, Math.ceil((deletedAt + retentionMs - now) / DAY_MS));
