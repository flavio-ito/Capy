const timeZone = "America/Sao_Paulo";
const dayMs = 86_400_000;
const zonedFormatter = new Intl.DateTimeFormat("pt-BR", {
  timeZone,
  year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
});

export function isCivilDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value);
}

export function civilDay(date: string) {
  return new Date(date + "T00:00:00Z");
}

export function civilKey(date: Date) {
  return date.toISOString().split("T")[0];
}

export function civilWeek(day: string) {
  const monday = civilDay(day);
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7);
  return Array.from({ length: 7 }, (_, offset) => civilKey(new Date(monday.getTime() + offset * dayMs)));
}

export function civilLabel(date: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("pt-BR", { ...options, timeZone: "UTC" }).format(civilDay(date));
}

function zonedParts(date: Date) {
  const parts = Object.fromEntries(zonedFormatter.formatToParts(date).map(({ type, value }) => [type, value]));
  return {
    date: parts.year.padStart(4, "0") + "-" + parts.month + "-" + parts.day,
    time: parts.hour + ":" + parts.minute + ":" + parts.second,
  };
}

export function todayInSaoPaulo(now = new Date()) {
  return zonedParts(now).date;
}

export function timeInSaoPaulo(instant: string) {
  return zonedParts(new Date(instant)).time.slice(0, 5);
}

export function resolveSaoPauloTime(day: string, time: unknown) {
  if (!isCivilDate(day) || typeof time !== "string" || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;

  const wallTime = Date.parse(day + "T" + time + ":00Z");
  // Test both offsets near a transition and verify the civil date and time by round trip.
  for (const sample of [wallTime - dayMs, wallTime + dayMs]) {
    const local = zonedParts(new Date(sample));
    const offset = Date.parse(local.date + "T" + local.time + "Z") - sample;
    const instant = new Date(wallTime - offset);
    if (!Number.isFinite(instant.getTime())) continue;
    const resolved = zonedParts(instant);
    if (resolved.date === day && resolved.time === time + ":00") return instant.toISOString();
  }
  return null;
}
