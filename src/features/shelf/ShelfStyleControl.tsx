import { DECOR, shelfStyle, WOODS, type DecorKind, type Wood } from './decorStore';
import { useShelfStyle } from './ShelfDecor';
import footer from './LibraryFooter.module.css';
import toolbar from './ShelfToolbar.module.css';

/** Dress the shelf: its wood, and what stands at either end. */
export function ShelfStyleControl() {
  const dress = useShelfStyle();
  return (
    <div className={`${footer.sound} ${footer.styleRow}`} role="group" aria-labelledby="shelf-style-label">
      <span id="shelf-style-label" className={footer.note}>
        Your shelf
      </span>
      <label className={toolbar.sort}>
        <span>Wood</span>
        <select value={dress.wood} onChange={(e) => shelfStyle.set({ wood: e.target.value as Wood })}>
          {WOODS.map((w) => (
            <option key={w.id} value={w.id}>
              {w.label}
            </option>
          ))}
        </select>
      </label>
      <label className={toolbar.sort}>
        <span>Left end</span>
        <select value={dress.start} onChange={(e) => shelfStyle.set({ start: e.target.value as DecorKind })}>
          {DECOR.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label}
            </option>
          ))}
        </select>
      </label>
      <label className={toolbar.sort}>
        <span>Right end</span>
        <select value={dress.end} onChange={(e) => shelfStyle.set({ end: e.target.value as DecorKind })}>
          {DECOR.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
