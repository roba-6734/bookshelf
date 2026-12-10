import { AnimatePresence, MotionConfig } from 'motion/react';
import { useMatch } from 'react-router';
import { AddSheet } from './features/add/AddSheet';
import { arrivalStore } from './features/add/arrivalStore';
import { BookLayer } from './features/book/BookLayer';
import { ShelfPage } from './features/shelf/ShelfPage';
import { Toaster } from './ui/Toaster';
import { AppUpdates } from './ui/AppUpdates';

/** A new book slides onto the shelf; if nothing was added, focus goes back to "Add book". */
function onSheetGone() {
  if (!arrivalStore.land()) document.querySelector<HTMLButtonElement>('[data-add-book]')?.focus();
}

export function App() {
  const adding = !!useMatch('/add');
  return (
    <MotionConfig reducedMotion="user">
      <ShelfPage />
      <BookLayer />
      {/* Once the sheet has gone, a newly added book slides onto the shelf. */}
      <AnimatePresence onExitComplete={onSheetGone}>{adding && <AddSheet key="add" />}</AnimatePresence>
      <Toaster />
      <AppUpdates />
    </MotionConfig>
  );
}
