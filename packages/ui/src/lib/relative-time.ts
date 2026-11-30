export const MINUTE_MS = 60_000;
const HOUR_MS = 3_600_000;
export const DAY_MS = 86_400_000;

/** "vor 5 Minuten", "gestern": coarse, for lists and status lines. */
export const relativeTime = (
  at: number,
  now: number,
  locale: string
): string => {
  const format = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const elapsed = at - now;
  if (Math.abs(elapsed) < HOUR_MS) {
    return format.format(Math.round(elapsed / MINUTE_MS), "minute");
  }
  if (Math.abs(elapsed) < DAY_MS) {
    return format.format(Math.round(elapsed / HOUR_MS), "hour");
  }
  return format.format(Math.round(elapsed / DAY_MS), "day");
};
