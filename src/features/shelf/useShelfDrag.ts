import { useEffect, useRef, type RefObject } from 'react';
import type { Anchor } from '../../lib/arrange';
import styles from './Shelf.module.css';

/**
 * Arranging by hand. With a mouse, drag a spine; with a finger, press and
 * hold, then drag (so a swipe still scrolls). The book comes off the shelf
 * into your hand, a line of lamp light shows where it will go, and letting go
 * puts it there. Esc puts it back. Near the top or bottom of the window the
 * page scrolls, for long shelves.
 *
 * Native listeners on the list, so nothing re-renders while dragging.
 */
const SLOP = 6; // px a mouse moves before a press becomes a drag
const HOLD = 380; // ms a finger rests before it picks a book up
const TOUCH_SLOP = 10; // a finger moving further first is scrolling
const EDGE = 72; // px from the window's edge where it scrolls
const ROW_GAP = 4;

interface Target {
  anchor: Anchor;
  rect: DOMRect;
  side: 'before' | 'after';
}

export function useShelfDrag(
  listRef: RefObject<HTMLUListElement | null>,
  enabled: boolean,
  onDrop: (id: string, anchor: Anchor) => void,
) {
  const cfg = useRef({ enabled, onDrop });
  cfg.current = { enabled, onDrop };

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    let suppressClick = false;
    let end: (() => void) | null = null;

    const onPointerDown = (e: PointerEvent) => {
      if (!cfg.current.enabled || e.button !== 0 || end) return;
      const spine = (e.target as Element).closest<HTMLElement>('button[data-spine]');
      const slot = spine?.closest<HTMLElement>('li[data-book-id]');
      if (!spine || !slot || spine.dataset.dimmed) return;
      const id = slot.dataset.bookId!;
      const touch = e.pointerType !== 'mouse';
      const start = { x: e.clientX, y: e.clientY };
      let pointer = { ...start };
      let dragging = false;
      let ghost: HTMLElement | null = null;
      let marker: HTMLElement | null = null;
      let grab = { x: 0, y: 0 };
      let target: Target | null = null;
      let frame = 0;
      const hold = touch ? setTimeout(() => begin(), HOLD) : undefined;

      const begin = () => {
        dragging = true;
        navigator.vibrate?.(8);
        const book = slot.querySelector<HTMLElement>('[data-part="book"]')!;
        const r = book.getBoundingClientRect();
        grab = { x: pointer.x - r.left, y: pointer.y - r.top };
        ghost = document.createElement('div');
        ghost.className = styles.ghost!;
        ghost.setAttribute('style', slot.getAttribute('style') ?? '');
        ghost.setAttribute('aria-hidden', 'true');
        const copy = book.cloneNode(true) as HTMLElement;
        for (const el of [copy, ...copy.querySelectorAll<HTMLElement>('[style]')]) {
          el.style.removeProperty('transform');
        }
        copy.querySelector('button')?.removeAttribute('data-spine');
        copy.querySelector('button')?.setAttribute('tabindex', '-1');
        ghost.append(copy);
        marker = document.createElement('div');
        marker.className = styles.dropMarker!;
        marker.hidden = true;
        document.body.append(ghost, marker);
        slot.dataset.dragging = '';
        list.dataset.dragging = '';
        frame = requestAnimationFrame(tick);
      };

      /** Every frame: follow the pointer, scroll near the edges, find the gap. */
      const tick = () => {
        const edge = pointer.y < EDGE ? pointer.y - EDGE : pointer.y > innerHeight - EDGE ? pointer.y - innerHeight + EDGE : 0;
        if (edge) window.scrollBy(0, Math.round(edge / 4));
        if (ghost) ghost.style.transform = `translate(${pointer.x - grab.x}px, ${pointer.y - grab.y}px) rotate(-4deg)`;
        target = findTarget(list, slot, pointer);
        if (marker) {
          marker.hidden = !target;
          if (target) {
            const x = target.side === 'before' ? target.rect.left - 3 : target.rect.right + 1;
            marker.style.transform = `translate(${x}px, ${target.rect.top + 6}px)`;
            marker.style.height = `${target.rect.height - 6}px`;
          }
        }
        frame = requestAnimationFrame(tick);
      };

      const onMove = (ev: PointerEvent) => {
        if (ev.pointerId !== e.pointerId) return;
        pointer = { x: ev.clientX, y: ev.clientY };
        const moved = Math.hypot(pointer.x - start.x, pointer.y - start.y);
        if (dragging) return;
        if (touch && moved > TOUCH_SLOP) finish(false);
        else if (!touch && moved > SLOP) begin();
      };
      // Once a finger has picked a book up, it drags instead of scrolling.
      const onTouchMove = (ev: TouchEvent) => {
        if (dragging && ev.cancelable) ev.preventDefault();
      };
      const onUp = (ev: PointerEvent) => ev.pointerId === e.pointerId && finish(dragging);
      const onCancel = (ev: PointerEvent) => ev.pointerId === e.pointerId && finish(false);
      const onKey = (ev: KeyboardEvent) => {
        if (ev.key === 'Escape' && dragging) {
          ev.preventDefault();
          ev.stopPropagation();
          finish(false);
        }
      };
      const onContextMenu = (ev: Event) => (dragging || touch) && ev.preventDefault();

      const finish = (commit: boolean) => {
        clearTimeout(hold);
        cancelAnimationFrame(frame);
        removeEventListener('pointermove', onMove);
        removeEventListener('pointerup', onUp);
        removeEventListener('pointercancel', onCancel);
        removeEventListener('keydown', onKey, true);
        removeEventListener('touchmove', onTouchMove);
        list.removeEventListener('contextmenu', onContextMenu);
        ghost?.remove();
        marker?.remove();
        delete slot.dataset.dragging;
        delete list.dataset.dragging;
        end = null;
        if (dragging) {
          // the click that ends a drag doesn't open the book
          suppressClick = true;
          setTimeout(() => (suppressClick = false), 0);
          if (commit && target) cfg.current.onDrop(id, target.anchor);
        }
      };
      end = () => finish(false);

      addEventListener('pointermove', onMove);
      addEventListener('pointerup', onUp);
      addEventListener('pointercancel', onCancel);
      addEventListener('keydown', onKey, true);
      addEventListener('touchmove', onTouchMove, { passive: false });
      list.addEventListener('contextmenu', onContextMenu);
    };

    const onClick = (e: MouseEvent) => {
      if (!suppressClick) return;
      e.preventDefault();
      e.stopPropagation();
    };

    list.addEventListener('pointerdown', onPointerDown);
    list.addEventListener('click', onClick, true);
    return () => {
      end?.();
      list.removeEventListener('pointerdown', onPointerDown);
      list.removeEventListener('click', onClick, true);
    };
  }, [listRef]);
}

/** The gap nearest the pointer: on its row, beside the closest book. */
function findTarget(list: HTMLElement, dragged: HTMLElement, p: { x: number; y: number }): Target | null {
  const slots = [...list.querySelectorAll<HTMLElement>('li[data-book-id]:not([data-dimmed])')];
  let best: { el: HTMLElement; rect: DOMRect; dy: number; dx: number } | null = null;
  for (const el of slots) {
    const rect = el.getBoundingClientRect();
    const dy = p.y < rect.top ? rect.top - p.y : p.y > rect.bottom ? p.y - rect.bottom : 0;
    const dx = Math.abs(p.x - (rect.left + rect.width / 2));
    if (!best || dy < best.dy - ROW_GAP || (Math.abs(dy - best.dy) <= ROW_GAP && dx < best.dx)) {
      best = { el, rect, dy, dx };
    }
  }
  // over its own empty place: it goes back where it was
  if (!best || best.el === dragged) return null;
  const side = p.x < best.rect.left + best.rect.width / 2 ? 'before' : 'after';
  const ref = best.el.dataset.bookId!;
  return { anchor: side === 'before' ? { before: ref } : { after: ref }, rect: best.rect, side };
}
