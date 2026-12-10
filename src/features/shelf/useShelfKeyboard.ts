import { useCallback, useRef, useState, type KeyboardEvent } from 'react';
import type { Step } from '../../lib/arrange';

/**
 * Roving focus over the shelf: Tab enters once, arrows move.
 * Left/Right follow shelf order; Up/Down jump to the nearest book on the row
 * above/below (by position on screen, since rows wrap with the window);
 * Home/End go to the first/last book. When arranging, Alt with Left/Right
 * moves the focused book itself.
 */
export function useShelfKeyboard(navigableIds: readonly string[], onMove?: (id: string, dir: Step) => void) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());

  const current = activeId && navigableIds.includes(activeId) ? activeId : (navigableIds[0] ?? null);

  // One stable ref callback per id, so memoised spines don't re-render.
  const refCallbacks = useRef(new Map<string, (el: HTMLButtonElement | null) => void>());
  const register = useCallback((id: string) => {
    let cb = refCallbacks.current.get(id);
    if (!cb) {
      cb = (el) => {
        if (el) buttons.current.set(id, el);
        else buttons.current.delete(id);
      };
      refCallbacks.current.set(id, cb);
    }
    return cb;
  }, []);

  const focus = (id: string | undefined) => {
    if (!id) return;
    setActiveId(id);
    buttons.current.get(id)?.focus();
  };

  const vertical = (from: string, dir: 1 | -1): string | undefined => {
    // Layout position of the slot, ignoring transforms (a re-sort may be mid-flight).
    const rectOf = (id: string) => {
      const li = buttons.current.get(id)?.parentElement;
      return li ? { left: li.offsetLeft, top: li.offsetTop, width: li.offsetWidth } : undefined;
    };
    const origin = rectOf(from);
    if (!origin) return undefined;
    const cx = origin.left + origin.width / 2;
    let best: { id: string; top: number; dx: number } | undefined;
    for (const id of navigableIds) {
      const r = rectOf(id);
      if (!r) continue;
      const dy = (r.top - origin.top) * dir;
      if (dy < 4) continue; // same row or wrong direction
      const dx = Math.abs(r.left + r.width / 2 - cx);
      if (!best || r.top * dir < best.top * dir - 4 || (Math.abs(r.top - best.top) <= 4 && dx < best.dx)) {
        best = { id, top: r.top, dx };
      }
    }
    return best?.id;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (current && onMove && e.altKey && !e.metaKey && !e.ctrlKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      onMove(current, e.key === 'ArrowRight' ? 1 : -1);
      return;
    }
    if (!current || e.altKey || e.metaKey || e.ctrlKey) return;
    const i = navigableIds.indexOf(current);
    let target: string | undefined;
    switch (e.key) {
      case 'ArrowRight':
        target = navigableIds[Math.min(i + 1, navigableIds.length - 1)];
        break;
      case 'ArrowLeft':
        target = navigableIds[Math.max(i - 1, 0)];
        break;
      case 'ArrowDown':
        target = vertical(current, 1);
        break;
      case 'ArrowUp':
        target = vertical(current, -1);
        break;
      case 'Home':
        target = navigableIds[0];
        break;
      case 'End':
        target = navigableIds[navigableIds.length - 1];
        break;
      default:
        return;
    }
    e.preventDefault();
    focus(target);
  };

  return { activeId: current, setActiveId, register, onKeyDown };
}
