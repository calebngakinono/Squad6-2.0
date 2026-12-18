// Pure formatting for the result card, unit-tested.

/** 42 → "42m", 95 → "1h 35m"; under a minute in seconds ("8s"), never "0m". */
export const cardDuration = (minutes: number) => {
  if (minutes < 1) return `${Math.max(1, Math.round(minutes * 60))}s`;
  const m = Math.round(minutes);
  return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`;
};

const METRES_PER_MILE = 1609.344;

/** A distance from the server (GPS of an older live workout, or a health-app record): "5.00 km" / "3.11 mi". */
export function formatDistance(metres: number, miles: boolean): string {
  const value = metres / (miles ? METRES_PER_MILE : 1000);
  return `${value.toFixed(2)} ${miles ? "mi" : "km"}`;
}
