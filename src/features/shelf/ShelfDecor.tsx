import { useSyncExternalStore } from 'react';
import { Bookend, Candle, Lamp, Mug, Plant, Stack } from './Decor';
import { shelfStyle, type DecorKind } from './decorStore';
import styles from './Shelf.module.css';

export function useShelfStyle() {
  return useSyncExternalStore(shelfStyle.subscribe, shelfStyle.get, shelfStyle.get);
}

/** The object at one end of the shelf; mirrored at the right end where it has a side. */
export function ShelfDecor({ kind, side, as: Tag = 'li' }: { kind: DecorKind; side: 'start' | 'end'; as?: 'li' | 'div' }) {
  if (kind === 'none') return null;
  const mirror = side === 'end';
  const art = {
    plant: <Plant />,
    candle: <Candle />,
    mug: <Mug mirror={!mirror} />,
    lamp: <Lamp mirror={mirror} />,
    bookend: <Bookend mirror={mirror} />,
    stack: <Stack />,
  }[kind];
  return (
    // the stack of books is .pile: .stack is the shelf itself
    <Tag className={`${styles.decor} ${styles[kind === 'stack' ? 'pile' : kind]}`} data-side={side} aria-hidden="true">
      {art}
    </Tag>
  );
}
