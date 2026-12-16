const SHORT = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", timeZone: "UTC" });
const LONG = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const WEEKDAY = new Intl.DateTimeFormat("es-CO", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const TIME = new Intl.DateTimeFormat("es-CO", { hour: "numeric", minute: "2-digit", timeZone: "America/Bogota" });
const DAY_IN_BOGOTA = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" });

const clean = (s: string) => s.replace(/\./g, "").replace(/\s+de\s+/g, " ");

/** "2026-12-16" → "16 dic". Dates without time are read as calendar days, never shifted by time zone. */
export function shortDate(day: string): string {
  return clean(SHORT.format(new Date(`${day}T00:00:00Z`)));
}

/** "2026-12-16" → "16 dic 2026" */
export function longDate(day: string): string {
  return clean(LONG.format(new Date(`${day}T00:00:00Z`)));
}

/** A heading for a group of the same day: "Hoy", "Ayer" or "lun 14 dic". */
export function dayHeading(day: string, today: string): string {
  if (day === today) return "Hoy";
  const yesterday = new Date(`${today}T00:00:00Z`);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  if (day === yesterday.toISOString().slice(0, 10)) return "Ayer";
  return clean(WEEKDAY.format(new Date(`${day}T00:00:00Z`))).replace(",", "");
}

/** A moment, as people say it in Colombia: "Hoy · 4:12 p. m." or "14 dic · 9:05 a. m." */
export function momentLabel(iso: string, today: string): string {
  const d = new Date(iso);
  const day = DAY_IN_BOGOTA.format(d);
  const time = TIME.format(d).replace(/\s/g, " ");
  return `${day === today ? "Hoy" : shortDate(day)} · ${time}`;
}
