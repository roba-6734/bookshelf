/**
 * Moving a book in your own arrangement. The shelf may show only some books
 * (a status tab, a shelf, a search), so a move is made relative to a visible
 * neighbour and applied to the whole library's order.
 */
export type Anchor = { before: string } | { after: string };
export type Step = -1 | 1;

/** The full order with `id` moved next to its anchor. */
export function place(order: readonly string[], id: string, anchor: Anchor): string[] {
  const rest = order.filter((x) => x !== id);
  const ref = 'before' in anchor ? anchor.before : anchor.after;
  const i = rest.indexOf(ref);
  if (i < 0 || ref === id) return [...order];
  rest.splice('before' in anchor ? i : i + 1, 0, id);
  return rest;
}

/** One place left or right among the visible books; undefined at either end. */
export function stepAnchor(visible: readonly string[], id: string, dir: Step): Anchor | undefined {
  const i = visible.indexOf(id);
  if (i < 0) return undefined;
  const neighbour = visible[i + dir];
  if (!neighbour) return undefined;
  return dir === 1 ? { after: neighbour } : { before: neighbour };
}

export const sameOrder = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((x, i) => x === b[i]);
