import { library } from './library';
import { seedLibrary } from './seed';
import { stressLibrary } from './stress';

/**
 * Development only (tree-shaken from production builds):
 * - an empty library is filled with the sample classics on start,
 *   unless the URL has ?empty (to see the empty state);
 * - window.myLibrary.seed() / .clear() / .reset() for manual resets;
 * - window.myLibrary.stress(300) to test the shelf with many books.
 */
export async function installDevTools() {
  const w = window as unknown as { myLibrary: unknown };
  w.myLibrary = {
    seed: () => {
      sessionStorage.removeItem('myLibrary:keepEmpty');
      return seedLibrary();
    },
    clear: () => library.clearAll(),
    /** Fill the shelf up to `total` books with generated ones. */
    stress: (total = 300) => stressLibrary(total),
    reset: async () => {
      sessionStorage.removeItem('myLibrary:keepEmpty');
      await library.clearAll();
      return seedLibrary();
    },
  };
  const params = new URLSearchParams(location.search);
  if (params.has('empty')) {
    await library.clearAll();
    // Drop the flag, so a reload doesn't wipe the library again.
    params.delete('empty');
    const search = params.toString();
    history.replaceState(history.state, '', location.pathname + (search ? `?${search}` : '') + location.hash);
    sessionStorage.setItem('myLibrary:keepEmpty', '1');
    return;
  }
  // After ?empty, stay empty for this tab instead of re-seeding on reload.
  if (sessionStorage.getItem('myLibrary:keepEmpty')) return;
  if ((await library.countBooks()) === 0) await seedLibrary();
}
