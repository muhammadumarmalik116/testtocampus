// Dates are shown and counted in Pakistan time, whatever the server's clock zone.
const TZ = "Asia/Karachi";

// Today's date in Pakistan as "YYYY-MM-DD".
export function todayInPakistan(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

// Whole days from today (in Pakistan) to a date such as "2026-12-20". Negative when past.
export function daysLeft(date: string, now: Date = new Date()): number {
  const toUtc = (d: string) => { const [y, m, day] = d.split("-").map(Number); return Date.UTC(y, m - 1, day); };
  return Math.round((toUtc(date) - toUtc(todayInPakistan(now))) / 86_400_000);
}

export function daysLabel(n: number): string {
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  return `${n} days left`;
}

// "20 Dec 2026"
export function formatDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

// "Fri 25 Dec"
export function formatDay(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).replace(",", "");
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", { timeZone: TZ, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
