import { AnimatePresence, MotionConfig } from 'motion/react';
import { useRef } from 'react';
import { useLocation, useMatch } from 'react-router';
import { AddSheet } from './features/add/AddSheet';
import { arrivalStore } from './features/add/arrivalStore';
import { BookLayer } from './features/book/BookLayer';
import { ShelfPage } from './features/shelf/ShelfPage';
import { YearPage } from './features/year/YearPage';
import { Toaster } from './ui/Toaster';
import { AppUpdates } from './ui/AppUpdates';

/** A new book slides onto the shelf; if nothing was added, focus goes back to "Add book". */
function onSheetGone() {
  if (!arrivalStore.land()) document.querySelector<HTMLButtonElement>('[data-add-book]')?.focus();
}

export function App() {
  const adding = !!useMatch('/add');
  // The year page stays underneath a book opened from it.
  const yearParam = useMatch('/year/:year')?.params.year;
  const bookOpen = !!useMatch('/book/:id');
  const fromYear = !!(useLocation().state as { fromYear?: boolean } | null)?.fromYear;
  const lastYear = useRef<number | undefined>(undefined);
  if (yearParam && /^\d{4}$/.test(yearParam)) lastYear.current = Number(yearParam);
  const year = yearParam ? lastYear.current : bookOpen && fromYear ? lastYear.current : undefined;
  return (
    <MotionConfig reducedMotion="user">
      <ShelfPage />
      {year !== undefined && (
        <div inert={bookOpen}>
          <YearPage year={year} />
        </div>
      )}
      <BookLayer />
      {/* Once the sheet has gone, a newly added book slides onto the shelf. */}
      <AnimatePresence onExitComplete={onSheetGone}>{adding && <AddSheet key="add" />}</AnimatePresence>
      <Toaster />
      <AppUpdates />
    </MotionConfig>
  );
}
