// Pure helpers for useCountUp (count-up.tsx), kept free of React Native so Node tests can import them.

/**
 * A plain number as already formatted for display ("1,280", "5.24", "12") split into what can count up.
 * Anything else (times like "12:04", "Not recorded", "–") is shown as it is.
 */
export function countable(formatted: string): { value: number; decimals: number; grouped: boolean } | null {
  const m = /^(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?$/.exec(formatted);
  if (!m) return null;
  return { value: Number(formatted.replace(/,/g, "")), decimals: m[2]?.length ?? 0, grouped: formatted.includes(",") || Number(m[1].replace(/,/g, "")) >= 1000 };
}

export function formatCount(n: number, decimals: number, grouped: boolean): string {
  return n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: grouped });
}

