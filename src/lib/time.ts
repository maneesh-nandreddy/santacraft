export const TZ = "Asia/Kolkata";

/** Today's date (YYYY-MM-DD) in IST, regardless of server timezone. */
export function todayIST(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(now);
}

export function formatDateIST(value: string | Date, opts?: Intl.DateTimeFormatOptions): string {
  const d = typeof value === "string" ? new Date(value.length === 10 ? value + "T00:00:00+05:30" : value) : value;
  return new Intl.DateTimeFormat("en-IN", { timeZone: TZ, day: "numeric", month: "short", ...opts }).format(d);
}

export function formatDateTimeIST(value: string | Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: TZ,
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(typeof value === "string" ? new Date(value) : value);
}

/** Whole days from `from` to `to` (both YYYY-MM-DD). Negative if `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  const a = Date.parse(from + "T00:00:00Z");
  const b = Date.parse(to + "T00:00:00Z");
  return Math.round((b - a) / 86_400_000);
}
