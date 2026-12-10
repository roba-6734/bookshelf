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

/** A mug of tea, glazed deep teal, handle towards the books' side it stands on. */
export function Mug({ mirror = false }: { mirror?: boolean }) {
  return (
    <svg viewBox="0 0 64 52" width="64" height="52" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="decor-glaze" x1="0" x2="1">
          <stop offset="0" stopColor="#2c535c" />
          <stop offset="0.35" stopColor="#4f8590" />
          <stop offset="1" stopColor="#26474f" />
        </linearGradient>
      </defs>
      <g transform={mirror ? 'translate(64 0) scale(-1 1)' : undefined}>
        {/* handle */}
        <path d="M44 20c11 0 12 18 0 19" fill="none" stroke="#2f5961" strokeWidth="5" strokeLinecap="round" />
        {/* body */}
        <path d="M8 13h38v31c0 3.3-2.7 6-6 6H14c-3.3 0-6-2.7-6-6z" fill="url(#decor-glaze)" />
        {/* rim and tea */}
        <ellipse cx="27" cy="13" rx="19" ry="3.4" fill="#5f97a1" />
        <ellipse cx="27" cy="13.4" rx="16.5" ry="2.4" fill="#5b3a22" />
        <ellipse cx="22" cy="13" rx="5" ry="0.8" fill="rgb(255 230 190 / 0.35)" />
        {/* a band of glaze */}
        <rect x="8" y="22" width="38" height="2" fill="rgb(0 0 0 / 0.15)" />
      </g>
    </svg>
  );
}

/** A small reading lamp: brass stem, green enamel shade, its light falling on the board. */
export function Lamp({ mirror = false }: { mirror?: boolean }) {
  return (
    <svg viewBox="0 0 84 128" width="84" height="128" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="decor-lamp-glow" cx="0.5" cy="0" r="1">
          <stop offset="0" stopColor="#ffe2a6" stopOpacity="0.6" />
          <stop offset="0.6" stopColor="#ffe2a6" stopOpacity="0.12" />
          <stop offset="1" stopColor="#ffe2a6" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="decor-brass" x1="0" x2="1">
          <stop offset="0" stopColor="#8a6a2e" />
          <stop offset="0.45" stopColor="#d8b46a" />
          <stop offset="1" stopColor="#7a5c26" />
        </linearGradient>
        <linearGradient id="decor-shade" x1="0" x2="1">
          <stop offset="0" stopColor="#1f4a33" />
          <stop offset="0.5" stopColor="#2f6b4a" />
          <stop offset="1" stopColor="#1a3d2a" />
        </linearGradient>
      </defs>
      <g transform={mirror ? 'translate(84 0) scale(-1 1)' : undefined}>
        {/* light falling from the shade */}
        <path d="M30 40 L6 128 H74 L52 40Z" fill="url(#decor-lamp-glow)" />
        {/* base and stem */}
        <ellipse cx="22" cy="124" rx="18" ry="4" fill="url(#decor-brass)" />
        <rect x="19" y="36" width="5" height="88" rx="2" fill="url(#decor-brass)" />
        {/* arm out over the books' end */}
        <path d="M21.5 38 C26 26 34 22 41 22" fill="none" stroke="#b8924c" strokeWidth="3.5" strokeLinecap="round" />
        {/* shade, tilted down */}
        <path d="M28 26 L56 20 L62 40 L24 44Z" fill="url(#decor-shade)" />
        <path d="M24 44 L62 40" stroke="#d8b46a" strokeWidth="1.5" />
        {/* the bulb's glow under the shade */}
        <ellipse cx="43" cy="42.5" rx="12" ry="2.6" fill="#fff1cc" />
      </g>
    </svg>
  );
}

/** A brass bookend: a plate the books lean on, with a rounded back. */
export function Bookend({ mirror = false }: { mirror?: boolean }) {
  return (
    <svg viewBox="0 0 44 96" width="44" height="96" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="decor-bookend" x1="0" x2="1">
          <stop offset="0" stopColor="#6f5426" />
          <stop offset="0.5" stopColor="#c9a35a" />
          <stop offset="1" stopColor="#6f5426" />
        </linearGradient>
      </defs>
      {/* drawn for the left end: the upright faces the books on the right */}
      <g transform={mirror ? 'translate(44 0) scale(-1 1)' : undefined}>
        <path d="M4 96 V40 C4 20 18 8 34 8 H40 V96Z" fill="url(#decor-bookend)" />
        <path d="M10 92 V42 C10 26 21 15 34 15" fill="none" stroke="rgb(255 240 200 / 0.28)" strokeWidth="2" />
        <rect x="0" y="92" width="44" height="4" rx="1" fill="#5a4320" />
      </g>
    </svg>
  );
}

/** A few books lying flat, the way a shelf collects them. */
export function Stack() {
  return (
    <svg viewBox="0 0 76 44" width="76" height="44" aria-hidden="true" focusable="false">
      <rect x="4" y="30" width="68" height="14" rx="1.5" fill="#7d2e2a" />
      <rect x="4" y="30" width="5" height="14" fill="rgb(0 0 0 / 0.2)" />
      <rect x="9" y="33" width="62" height="2" fill="#e8dcc0" opacity="0.65" />
      <rect x="9" y="38.5" width="62" height="1.2" fill="#e8dcc0" opacity="0.4" />
      <rect x="10" y="18" width="58" height="12" rx="1.5" fill="#2f4c6b" />
      <rect x="10" y="18" width="4" height="12" fill="rgb(0 0 0 / 0.2)" />
      <rect x="18" y="22.5" width="30" height="2.5" fill="#d9c58f" opacity="0.8" />
      <rect x="7" y="8" width="54" height="10" rx="1.5" fill="#c9b78f" />
      <rect x="7" y="8" width="4" height="10" fill="rgb(0 0 0 / 0.15)" />
      <rect x="14" y="11.5" width="38" height="1.5" fill="#5a4a34" opacity="0.6" />
    </svg>
  );
}
