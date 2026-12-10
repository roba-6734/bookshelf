/*
 * Two things that live on the shelf with the books: a trailing plant at the
 * start and a candle at the end. Drawn here, decorative only (aria-hidden),
 * and never moved or animated.
 */

const LEAF = 'M0 0C-5.5-3.2-8-9.6-3.6-14.4-1.8-16.4 0-15 0-13 0-15 1.8-16.4 3.6-14.4 8-9.6 5.5-3.2 0 0Z';

/** [x, y, rotation, scale, shade] for each leaf. */
const LEAVES: [number, number, number, number, number][] = [
  // the upright tuft
  [45, 56, 0, 1.2, 1],
  [36, 60, -34, 1.1, 0],
  [54, 59, 32, 1.1, 2],
  [28, 66, -64, 1, 1],
  [62, 65, 66, 1, 0],
  [40, 46, -12, 1, 2],
  [50, 45, 16, 0.95, 0],
  [45, 36, 4, 0.85, 1],
  [33, 52, -40, 0.9, 2],
  [57, 51, 42, 0.9, 1],
  // a long trail over the rim and down past the board
  [71, 72, 112, 0.95, 1],
  [76, 82, 140, 0.9, 2],
  [76, 93, 165, 0.85, 0],
  [79, 104, 180, 0.8, 1],
  [76, 115, 200, 0.75, 2],
  [79, 125, 175, 0.7, 0],
  // and a shorter one on the left
  [19, 72, -118, 0.9, 2],
  [14, 83, -150, 0.85, 0],
  [15, 95, -178, 0.78, 1],
  [12, 106, -160, 0.7, 2],
];
const SHADES = ['#3f6a35', '#55854a', '#6d9c5a'];

/** The pot stands on the board at y=112; the trails hang 18 units below it (see .plant). */
export function Plant() {
  return (
    <svg viewBox="0 0 92 132" width="92" height="132" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="decor-pot" x1="0" x2="1">
          <stop offset="0" stopColor="#8f4a2b" />
          <stop offset="0.35" stopColor="#bd6a42" />
          <stop offset="1" stopColor="#7a3d22" />
        </linearGradient>
      </defs>
      {/* pot */}
      <path d="M24 77h42l-5.5 35h-31z" fill="url(#decor-pot)" />
      <rect x="20" y="69" width="50" height="10" rx="1.5" fill="#c97a4f" />
      <rect x="20" y="77" width="50" height="2" fill="rgb(0 0 0 / 0.18)" />
      <ellipse cx="45" cy="70.5" rx="22" ry="2.2" fill="#3a271b" />
      {/* stems */}
      <g fill="none" stroke="#45663a" strokeWidth="1.2" strokeLinecap="round">
        <path d="M45 70V46M45 70C40 66 37 63 36 60M45 70C50 66 53 62 54 59M44 70C36 70 31 68 28 66M46 70C54 70 59 68 62 65" />
        <path d="M62 71C70 72 74 77 76 82 77 92 77 104 77 115 78 120 79 123 79 125" />
        <path d="M28 71C20 72 16 78 14 83 14 92 14 100 12 106" />
      </g>
      {/* leaves */}
      {LEAVES.map(([x, y, r, s, shade], i) => (
        <path
          key={i}
          d={LEAF}
          fill={SHADES[shade]}
          transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}
        />
      ))}
    </svg>
  );
}

export function Candle() {
  return (
    <svg viewBox="0 0 60 84" width="60" height="84" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="decor-glow">
          <stop offset="0" stopColor="#ffd88f" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffd88f" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="decor-glass" x1="0" x2="1">
          <stop offset="0" stopColor="rgb(255 255 255 / 0.2)" />
          <stop offset="0.25" stopColor="rgb(255 255 255 / 0.06)" />
          <stop offset="0.8" stopColor="rgb(255 255 255 / 0.04)" />
          <stop offset="1" stopColor="rgb(255 255 255 / 0.16)" />
        </linearGradient>
      </defs>
      <circle cx="30" cy="38" r="30" fill="url(#decor-glow)" />
      {/* wax, lit from within near the top */}
      <rect x="15" y="46" width="30" height="36" rx="2" fill="#efe3c9" />
      <rect x="15" y="46" width="30" height="8" rx="2" fill="#fff3d9" />
      {/* wick and flame */}
      <path d="M30 47v-4" stroke="#2b211a" strokeWidth="1.2" />
      <path d="M30 31C33.5 36 34 40 30 44 26 40 26.5 36 30 31Z" fill="#ffc96b" />
      <path d="M30 36C31.6 39 31.6 41 30 43 28.4 41 28.4 39 30 36Z" fill="#fff6dc" />
      {/* the glass jar around it */}
      <rect x="12" y="40" width="36" height="44" rx="4" fill="url(#decor-glass)" stroke="rgb(255 255 255 / 0.22)" />
    </svg>
  );
}
