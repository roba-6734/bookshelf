import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { useLocation, useMatch, useNavigate } from 'react-router';
import { loadNotesEditor } from './NotesPage';
import { deleteAfterClose } from './deleteBook';
import { OpenBook } from './OpenBook';
import { openBookStore } from './openBookStore';

export type BookPhase = 'opening' | 'open' | 'closing';

interface Shown {
  id: string;
  /** Opened by picking a spine (so Back returns to the shelf and the book flies). */
  fromShelf: boolean;
  /** Opened from the year page: closing returns there. */
  fromYear: boolean;
}

/**
 * Owns the /book/:id route. The URL decides whether a book is open; this layer
 * keeps it mounted long enough to play the closing sequence, whatever closed
 * it: Esc, the close button, a click outside, or the browser's Back button.
 */
export function BookLayer() {
  const routeId = useMatch('/book/:id')?.params.id;
  const location = useLocation();
  const navigate = useNavigate();
  const [shown, setShown] = useState<Shown | null>(null);
  const [phase, setPhase] = useState<BookPhase>('opening');

  useLayoutEffect(() => {
    if (routeId && routeId !== shown?.id) {
      const state = location.state as { fromShelf?: boolean; fromYear?: boolean } | null;
      void loadNotesEditor(); // fetch the editor while the book is in flight
      setShown({ id: routeId, fromShelf: !!state?.fromShelf, fromYear: !!state?.fromYear });
      setPhase('opening');
      openBookStore.set(routeId);
    } else if (!routeId && shown && phase !== 'closing') {
      setPhase('closing');
    }
  }, [routeId, shown, phase, location.state]);

  const requestClose = useCallback(() => {
    if (!shown) return;
    if (shown.fromShelf || shown.fromYear) navigate(-1);
    else navigate({ pathname: '/', search: location.search }, { replace: true });
  }, [shown, navigate, location.search]);

  const onClosed = useCallback(() => {
    const id = shown?.id;
    const toYear = shown?.fromYear;
    setShown(null);
    openBookStore.set(null);
    if (id) {
      void deleteAfterClose.runIfPending(id).then((deleted) => {
        if (deleted) return;
        if (toYear) document.querySelector<HTMLElement>(`[data-year-book="${id}"]`)?.focus();
        else focusSpine(id);
      });
    }
  }, [shown]);

  // While a book is out, the page behind it doesn't scroll.
  useEffect(() => {
    if (!shown) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [shown]);

  if (!shown) return null;
  return (
    <OpenBook
      key={shown.id}
      bookId={shown.id}
      phase={phase}
      animateFromShelf={shown.fromShelf}
      onOpened={() => setPhase('open')}
      onClosed={onClosed}
      requestClose={requestClose}
    />
  );
}

/** Focus goes back to the spine the book came from. */
function focusSpine(id: string) {
  requestAnimationFrame(() => {
    document.querySelector<HTMLButtonElement>(`[data-book-id="${id}"] button`)?.focus({ preventScroll: true });
  });
}
