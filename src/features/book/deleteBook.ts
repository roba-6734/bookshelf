import { library } from '../../data/library';
import { toast } from '../../ui/toast';

/*
 * A book being deleted first goes back to its place on the shelf (the usual
 * closing flight), then is removed, so the gap it leaves is where it lived.
 */
let pending: string | null = null;

export const deleteAfterClose = {
  request(id: string) {
    pending = id;
  },
  /** Called by the book layer once the closing sequence has finished. */
  async runIfPending(id: string): Promise<boolean> {
    if (pending !== id) return false;
    pending = null;
    // Focus moves to the next book along (or the one before), not into the void.
    const spines = [...document.querySelectorAll<HTMLButtonElement>('[data-book-id] > button')];
    const at = spines.findIndex((b) => b.parentElement?.dataset.bookId === id);
    const neighbour = spines[at + 1] ?? spines[at - 1];
    const bundle = await library.deleteBook(id);
    if (!bundle) return true;
    if (neighbour) neighbour.focus({ preventScroll: true });
    else document.querySelector<HTMLButtonElement>('[data-add-book]')?.focus();
    toast.show(`Deleted ${bundle.book.title}.`, {
      label: 'Undo',
      run: () => void library.restoreBook(bundle),
    });
    return true;
  },
};
