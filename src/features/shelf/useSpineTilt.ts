import { useMemo } from 'react';

/**
 * One delegated listener for the whole shelf: the book under the pointer leans
 * towards it, and the lamp's highlight slides along its cloth. Only that one
 * book is touched. Each frame writes inline transforms on exactly the three
 * things that move (the book, its top edge, the highlight): a CSS variable on
 * the slot would restyle everything inheriting it, and :has() selectors would
 * restyle the shelf, and on a 300-book shelf both showed up in the profile.
 *
 *   tip   the head comes towards you, more when you reach for the top
 *   turn  about the spine's length: the pointer's side comes forward
 *
 *   data-tilt    following the pointer (or a finger, while pressed)
 *   data-lifted  lingers a moment after, so the top edge stays while it settles
 *   data-kbd     focused from the keyboard: lifted in its resting pose
 *
 * Pointer tilting is off with reduced motion; the CSS also drops the lift.
 */
const LINGER = 260;

export function useSpineTilt() {
  return useMemo(() => {
    let current: HTMLElement | null = null;
    let parts: { book: HTMLElement; head: HTMLElement; sheen: HTMLElement } | null = null;
    /** The current spine's untilted box, measured once when the pointer arrives. */
    let box = { left: 0, width: 1, top: 0, height: 1 };
    let frame = 0;
    let x = 0;
    let y = 0;
    let pressed = false;
    const timers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();
    const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

    /** The slot of the spine under the pointer; a book that doesn't match the search stays put. */
    const slotAt = (t: EventTarget | null) => {
      const spine = t instanceof Element ? t.closest<HTMLElement>('button[data-spine]') : null;
      if (!spine || spine.dataset.dimmed) return null;
      return spine.closest<HTMLElement>('li');
    };

    function release(slot: HTMLElement | null) {
      if (!slot) return;
      delete slot.dataset.tilt;
      if (parts) for (const el of Object.values(parts)) el.style.removeProperty('transform');
      clearTimeout(timers.get(slot));
      timers.set(slot, setTimeout(() => delete slot.dataset.lifted, LINGER));
    }

    function update() {
      frame = 0;
      const slot = current;
      if (!slot) return;
      // Only writes here: reading layout each frame would force a reflow of the shelf.
      const px = Math.min(1, Math.max(0, (x - box.left) / box.width)) - 0.5;
      const py = Math.min(1, Math.max(0, (y - box.top) / box.height));
      if (!parts) return;
      const tip = 3 + (1 - py) * 6; // degrees
      const turn = px * 18;
      parts.book.style.transform = `translateY(-9px) rotateX(${-tip.toFixed(2)}deg) rotateY(${turn.toFixed(2)}deg) scale(1.03)`;
      // the strip of page edges: depth x sin(tip + the eye's angle), halved for the
      // foreshortening of its far end, against the 25% of depth it is drawn at
      parts.head.style.transform = `scaleY(${((Math.sin(((tip + 3) * Math.PI) / 180) * 0.5) / 0.25).toFixed(3)})`;
      parts.sheen.style.transform = `translateY(${((py - 0.5) * 100).toFixed(1)}%)`;
    }

    function track(e: React.PointerEvent) {
      if (reduced()) return;
      if (e.pointerType !== 'mouse' && !pressed) return;
      const slot = slotAt(e.target);
      if (slot !== current) {
        // Read before writing: measuring after release() would force a reflow.
        if (slot) {
          const spine = slot.querySelector<HTMLElement>('button[data-spine]')!;
          const r = slot.getBoundingClientRect(); // the slot: the tilted spine would feed back
          box = { left: r.left, width: r.width, top: r.bottom - spine.offsetHeight, height: spine.offsetHeight };
        }
        release(current);
        current = slot;
        parts = slot
          ? {
              book: slot.querySelector<HTMLElement>('[data-part="book"]')!,
              head: slot.querySelector<HTMLElement>('[data-part="head"]')!,
              sheen: slot.querySelector<HTMLElement>('[data-part="sheen"]')!,
            }
          : null;
        if (slot) {
          clearTimeout(timers.get(slot));
          slot.dataset.lifted = '';
          slot.dataset.tilt = '';
        }
      }
      if (!slot) return;
      x = e.clientX;
      y = e.clientY;
      if (!frame) frame = requestAnimationFrame(update);
    }

    function stop() {
      pressed = false;
      cancelAnimationFrame(frame);
      frame = 0;
      release(current);
      current = null;
      parts = null;
    }

    return {
      onPointerMove: track,
      onPointerDown: (e: React.PointerEvent) => {
        pressed = true;
        track(e);
      },
      onPointerUp: (e: React.PointerEvent) => {
        if (e.pointerType !== 'mouse') stop();
      },
      onPointerCancel: stop,
      onPointerLeave: stop,
      onFocus: (e: React.FocusEvent) => {
        const slot = e.target instanceof HTMLElement && e.target.matches(':focus-visible') ? slotAt(e.target) : null;
        if (slot) slot.dataset.kbd = '';
      },
      onBlur: (e: React.FocusEvent) => {
        const slot = e.target instanceof Element ? e.target.closest<HTMLElement>('li') : null;
        if (slot) delete slot.dataset.kbd;
      },
    };
  }, []);
}
