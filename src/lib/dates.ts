const fmt = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

/** "2026-10-03" -> "3 Oct 2026" (locale order). Dates are calendar days, not instants. */
export function formatDay(iso: string | undefined): string | undefined {
  if (!iso) return undefined;
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return undefined;
  return fmt.format(new Date(y, m - 1, d));
}
