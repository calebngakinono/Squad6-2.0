/**
 * The rows a collapsed list shows: the first `count`, plus any row `keep` marks (my own squad or my
 * own rank) that would otherwise be hidden, so collapsing never hides where I stand. Expanded, all rows.
 * Order is kept. Pure, so it is unit-tested.
 */
export function previewRows<T>(rows: readonly T[], count: number, expanded: boolean, keep?: (row: T) => boolean): T[] {
  if (expanded || rows.length <= count) return [...rows];
  return rows.filter((row, i) => i < count || (keep?.(row) ?? false));
}

/** Whether a list is long enough to need a "Show all" row. */
export const needsToggle = (rows: readonly unknown[], count: number) => rows.length > count;
