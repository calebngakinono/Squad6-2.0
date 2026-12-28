// How a distance and a deadline read. Pure, so it is unit-tested.

const METRES_PER_MILE = 1609.344;

/** A distance from the server (GPS of an older live workout, or a health-app record): "5.00 km" / "3.11 mi". */
export function formatDistance(metres: number, miles: boolean): string {
  const value = metres / (miles ? METRES_PER_MILE : 1000);
  return `${value.toFixed(2)} ${miles ? "mi" : "km"}`;
}

/** "until 7:30 PM" today, "until tomorrow at 7:30 PM", "until Tuesday at 7:30 PM", or "until next Wednesday at …" a week ahead. */
export function until(date: Date, now = new Date()): string {
  const time = date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  if (date.toDateString() === now.toDateString()) return `until ${time}`;
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const weekday = date.toLocaleDateString(undefined, { weekday: "long" });
  const day = date.toDateString() === tomorrow.toDateString() ? "tomorrow" : date.getDay() === now.getDay() ? `next ${weekday}` : weekday;
  return `until ${day} at ${time}`;
}
