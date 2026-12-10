import { DexieLibraryRepository, LibraryDB } from './dexieRepository';
import type { LibraryRepository } from './repository';

/** The app-wide repository. Swap this line to change storage backends. */
export const library: LibraryRepository = new DexieLibraryRepository(new LibraryDB());
