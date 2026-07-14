/** Format a 0–1 ratio as a percentage string, or "—" when null. */
export function fmtPct(value: number | null | undefined, digits = 1): string {
  if (value == null) return "—";
  return `${(value * 100).toFixed(digits)}%`;
}

/** Format a win percentage (0–1) as ".XXX" like a standings table. */
export function fmtWinPct(value: number | null | undefined): string {
  if (value == null) return "—";
  return value.toFixed(3).replace(/^0/, "");
}

/** "YYYY-MM-DD" -> "Mon, Jul 14". */
export function fmtDate(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

/** "HH:MM:SS" -> "7:30 PM". */
export function fmtTime(t: string | null): string {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, "0")} ${period}`;
}
