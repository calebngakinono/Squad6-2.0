// Pure formatting for the result card, unit-tested.

/** 42 → "42m", 95 → "1h 35m"; under a minute in seconds ("8s"), never "0m". */
export const cardDuration = (minutes: number) => {
  if (minutes < 1) return `${Math.max(1, Math.round(minutes * 60))}s`;
  const m = Math.round(minutes);
  return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`;
};
