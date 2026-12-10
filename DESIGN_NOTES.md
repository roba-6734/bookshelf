# My Library: design notes

Status: **Phase 5 (ownership and finish) done, awaiting review.** Phases 0–4 approved 2026-12-09/10.

---

## 1. Subject, audience, job

- **Subject:** one person's shelf of books they have read, with their own notes inside each one.
- **Audience:** a single reader. Desktop for browsing and writing, phone for photographing covers.
- **Primary job:** photo to shelf in under 30 seconds, and coming back to notes should feel like pulling a book off a real shelf.

## 2. Direction: "the library stacks, after hours"

Not a cosy home library with a walnut shelf. The reference is the **public library stack room**: painted steel shelving, plaster walls, a date-due slip glued inside the back board, violet stamp ink, pencil notes in the margin, one reading lamp. It is institutional, a bit cool, and very quiet, so that the only colour in the room comes from the spines.

## 3. Palette

| Name | Hex | Role |
|---|---|---|
| **Plaster** | `#E3E5E1` | App background, the wall. A cool grey-green white, deliberately not cream. |
| **Stack enamel** | `#66736B` | The painted steel shelf: ledges and uprights. A mid-tone so both pale and black spines keep their edges against it. |
| **Bay shadow** | `#3F4842` | The dark space at the back of each shelf bay, behind the books. |
| **Wove** | `#F5F5F1` | Page paper inside the open book, and form fields. Cool off-white. |
| **Graphite** | `#272926` | All text. Pencil-lead grey, not a tinted near-black. A lighter **pencil** tint `#5E605B` is used for secondary text and page numbers. |
| **Stamp violet** | `#4F3A94` | The one accent: library date-stamp ink. Focus rings, the primary button, the "Saved" stamp, dates read. |

Contrast (WCAG): graphite on plaster 11.6, graphite on wove 13.4, violet on plaster 7.0, violet on wove 8.1, pencil on wove 5.8, pencil on plaster 5.0. All pass AA for body text.

Plus one non-palette effect: **lamp light**, a very faint warm radial glow (`#F2D9A0` at about 8% opacity) falling on the top-left of the shelf. Static, never animated.

## 4. Typography

Two families, both self-hosted through `@fontsource-variable` (no Google Fonts requests, so nothing leaves the device).

| Family | Role | Why |
|---|---|---|
| **Archivo** (variable: weight 100–900, width 62–125) | Spines, UI, the book title on the left page | Real spines use condensed type. Archivo's width axis lets a long title **narrow** to fit a thin spine before it has to shrink or truncate, which is how a book designer would fit it. Wide and heavy for the title page, narrow for spines, regular width for UI. |
| **Literata** (variable, with optical sizes) | Notes, quotes, all long-form reading and writing | Designed for long reading on screens. Used at text sizes only; there is no big high-contrast serif headline anywhere. |

**Scale** (the classic Bringhurst progression, in px): 12 · 14 · 16 · 18 · 21 · 24 · 36 · 48.
- Notes body: Literata 18/30 (line-height 1.65), measure capped at `34em` (about 65 characters).
- Quotes: Literata italic 21/32, hanging quotation mark, page number in pencil grey.
- UI: Archivo 14 and 16, weight 450, sentence case. No all-caps labels anywhere, including on stamps.
- Book title on the left page: Archivo width 112, weight 750, 36px.
- Spines: Archivo weight 600, width 62–100 depending on fit, 12–16px.

## 5. Layout and wireframes

### 5.1 The shelf (1440px)

Left-aligned header on one line, then the stack fills the window. Each shelf row is a steel ledge; books stand on it bottom-aligned, with uneven heights (see 6.3). Rows wrap: the number of books per row comes from the window width.

```
┌───────────────────────────────────────────────────────────────────────────┐
│ My Library      [ Search title or author     ]  Sort: Date read ▾ [Add book]│
│                                                                             │
│ ╔═════════════════════════════════════════════════════════════════════════╗ │
│ ║ ░░lamp glow░░                                                           ║ │
│ ║ ┌┐ ┌──┐┌┐┌───┐ ┌┐┌──┐┌─┐  ┌───┐┌┐ ┌──┐┌─┐┌┐ ┌───┐┌──┐ ┌┐┌─┐┌──┐        ║ │
│ ║ ││ │M │││ │ W ││ ││D ││A│  │ T ││ │ │F ││P││ │ │ J ││O │ ││ │S││  │        ║ │
│ ║ ││ │o │││ │ u ││ ││r ││l│  │ h ││ │ │r ││e││ │ │ a ││d │ ││ │h││  │        ║ │
│ ║ ││ │b │││ │ t ││ ││a ││i│  │ e ││ │ │a ││r││ │ │ n ││y │ ││ │.││  │        ║ │
│ ║ ││ │y │││ │ h ││ ││c ││c│  │   ││ │ │n ││s││ │ │ e ││s │ ││ │ ││  │        ║ │
│ ║ ││ │  │││ │   ││ ││  ││e│  │ ↑ ││ │ │k ││u││ │ │   ││  │ ││ │ ││  │        ║ │
│ ║ ││ │Mel│││ │Bro││ ││St││C│  │Woo││ │ │Sh││A││ │ │Aus││Ho│ ││ │ ││  │        ║ │
│ ║━┷┷━┷━━┷┷┷━┷━━━┷┷━┷┷━━┷┷━┷━━┷━━━┷┷━┷━┷━━┷┷━┷┷━┷━┷━━━┷┷━━┷━┷┷━┷━┷┷━━┷━━━━━━━━║ │  ← steel ledge
│ ║ ┌──┐┌┐┌─┐ ┌───┐┌┐ ...                                                    ║ │
│ ║ ...                                                                     ║ │
│ ║━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━║ │
│ ╚═════════════════════════════════════════════════════════════════════════╝ │
│                                               14 books   Export library     │
└───────────────────────────────────────────────────────────────────────────┘
     ↑ "The Moonstone" focused: tipped forward 6°, lifted 8px, shadow on bay
```

- Title runs top to bottom, rotated 90° (the English and American convention). Surname sits horizontal at the foot of the spine, like a publisher's mark.
- Each spine has two thin rules near head and tail in its text colour, like cloth-bound spines, and a faint cloth texture overlay.
- Search: books that don't match drop to 25% opacity and lose their tipping response. Nothing moves.
- Sort: date read (default, newest first), author, title, colour (rainbow by hue, with greys and blacks gathered at the end). Re-sort uses FLIP so books slide along and across rows.
- **Empty state:** the steel shelf with nothing on it, and one line beneath the ledge: "Your shelf is empty." with one button, **Add your first book**.

### 5.2 The shelf (390px)

```
┌──────────────────────────────┐
│ My Library        [Add book] │
│ [ Search            ] [Sort▾]│
│ ╔══════════════════════════╗ │
│ ║┌┐┌──┐┌┐┌───┐┌┐┌──┐┌─┐┌┐  ║ │
│ ║││││  ││││   ││││  ││ │││  ║ │
│ ║││││  ││││   ││││  ││ │││  ║ │
│ ║━┷┷┷━━┷┷┷┷━━━┷┷┷┷━━┷┷━┷┷┷━━║ │
│ ║┌──┐┌┐┌─┐┌───┐┌┐ ...       ║ │
│ ║━━━━━━━━━━━━━━━━━━━━━━━━━━║ │
│ ╚══════════════════════════╝ │
└──────────────────────────────┘
```

Spines scale to about 80% (height 150–190px, thickness 15–45px), so about 9–11 books per row. "Add book" stays in the top bar, within thumb reach of the camera flow.

### 5.3 The open book (1440px)

The room dims (plaster to about 60% darkness), the book sits in the centre at about 1100px wide. The book's boards are its spine colour; the pages are Wove.

```
┌───────────────────────────────────────────────────────────────────────────┐
│ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ dimmed shelf ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ │
│ ▓▓ ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┳━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓ ▓▓ │
│ ▓▓ ┃  ┌──────────┐                ┃                          Saved ✓ ┃ ▓▓ │  ← violet stamp
│ ▓▓ ┃  │          │  The Moonstone ┃ Notes                            ┃ ▓▓ │
│ ▓▓ ┃  │  cover   │  Wilkie Collins┃                                  ┃ ▓▓ │
│ ▓▓ ┃  │  image   │  1868, 528 pp  ┃ Betteredge's narration is the    ┃ ▓▓ │
│ ▓▓ ┃  │          │                ┃ best part. The way he keeps      ┃ ▓▓ │
│ ▓▓ ┃  └──────────┘                ┃ returning to Robinson Crusoe …   ┃ ▓▓ │
│ ▓▓ ┃  ★★★★☆                       ┃                                  ┃ ▓▓ │
│ ▓▓ ┃  ┌ Date due slip ─────────┐  ┃ ## The shivering sand            ┃ ▓▓ │
│ ▓▓ ┃  │ Started   3 OCT 2026  │  ┃ …                                ┃ ▓▓ │
│ ▓▓ ┃  │ Finished 21 OCT 2026  │  ┃                                  ┃ ▓▓ │
│ ▓▓ ┃  └───────────────────────┘  ┃ Quotes                           ┃ ▓▓ │
│ ▓▓ ┃  victorian  mystery  + tag   ┃ │ "It is a dreadful thing…"  p.212┃ ▓▓ │
│ ▓▓ ┃                    [Edit]   ┃ [Add quote]                      ┃ ▓▓ │
│ ▓▓ ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┻━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛ ▓▓ │
│ ▓▓                                                     [Close book]  ▓▓▓ │
└───────────────────────────────────────────────────────────────────────────┘
```

- **Left page** reads like a title page plus the library pocket: cover, title (Archivo wide), author, year and page count on one plain line, rating, then a **date-due slip** with the dates read printed in stamp violet with a slightly uneven baseline, like real stamping. Tags as plain words, not pills.
- **Right page** is the notes: a WYSIWYG Markdown editor in Literata, 65-character measure, with the quiet "Saved" stamp at the top right. Quotes come after the notes as pulled quotes with a pencil-grey page number in the margin.
- The gutter has a soft shading in the middle where the pages curve into the binding.

### 5.4 The open book (390px)

The spread can't fit, so the book opens to a single page that scrolls: a compact left page on top (cover thumbnail beside title, author, rating and the date slip), then the notes and quotes below. The close button sits in a top bar. Same choreography, but it ends full-screen.

### 5.5 Add book flow (quiet)

A full-screen sheet on Wove. This flow *is* a sequence (photo → crop → identify → save), so a small step indicator is legitimate here. "Skip for now" and "Type details instead" are visible on every step. Matches from Open Library are shown as their covers standing side by side, tap one to confirm. No cards.

## 6. Motion

Everything moves only because the reader did something, with two exceptions from the brief: the add-book slide-in and the open/close sequence.

1. **Hover/focus:** the spine tips forward around its bottom edge (rotateX about 6°, perspective) and lifts 8px, with its shadow falling on the bay. 150ms.
2. **Re-sort:** FLIP via Motion `layout`. About 450ms, spring with no bounce.
3. **Open (about 900ms total):** the book slides up and out of the row (shared layout, spine rect to centre), turns 90° to show its cover, then the front board swings open around the left edge to reveal the spread. The room dims during the slide.
4. **Close:** the exact reverse, back into its original slot. Focus returns to the spine.
5. **Add:** the new book slides in from the right end of its row into its slot and the neighbours make room. The one celebratory moment.
6. **Reduced motion:** hover becomes a plain outline; sort jumps; the open book cross-fades (200ms); the add slide becomes a 300ms fade.

Animations only use `transform` and `opacity`.

## 7. Principles

1. **The spines are the only colour.** Chrome is plaster, steel, graphite and one violet ink. If a UI element wants colour, it doesn't get it.
2. **Library hardware, not a cosy den.** Painted steel stacks, date-due slips, stamp ink, pencil. Each detail comes from a real library object, not from "bookish" mood.
3. **Objects behave like objects.** Books tip, slide, turn and open. Shadows only exist where an object casts one. No cards, no decorative gradients, no fade-ins on load.
4. **Quiet chrome, loud shelf.** The header is one line. Forms and the add flow are plain and fast. All the craft goes into the shelf and the opening.
5. **Never block the reader.** Every step of adding a book can be skipped; OCR failing is a normal path, not an error.

## 8. Review against the brief: what I changed and why

First draft (what a "library app" pulls towards) and what replaced it:

| First instinct | Problem | Revised to |
|---|---|---|
| Walnut wood shelf, warm amber lamp, cream walls | This is the cosy-library cliché and lands right on the cream-and-warm default the brief forbids. Warm brown wood also fights every orange, red and brown spine. | Painted steel library stacks in a grey-green **Stack enamel**, cool **Plaster** walls. Mid-tone, slightly cool, neutral to any spine mix. |
| A high-contrast serif display (Playfair / Cormorant) for headings, serif everywhere | Cream + serif display is the first generic tell. | **Archivo** variable (with its width axis) for spines and UI, **Literata** only for reading and writing, at text sizes. |
| A terracotta or oxblood accent | Terracotta is the named tell. Oxblood would just be "warm clay" again. | **Stamp violet**, the ink of library date stamps. Specific to the subject and distinct from any typical spine colour. |
| An all-caps "DATE DUE" stamp label and caps section labels | All-caps eyebrows are a named tell. | Sentence case everywhere, including the slip. Labels only where they carry information (the slip's "Started" and "Finished"). |
| Dark "reading room at night" mode with an amber glow | Close to the dark-plus-one-accent default, and dark rooms make dark spines vanish. | Kept only as the faint static lamp glow on a light room. |
| Search results and Open Library matches as rounded cards | The SaaS card kit. | Matches shown as their covers standing side by side; nothing else on the page is a card. |
| Meta line like "1868 · 528 pages · Collins" | Middle-dot meta strings are a template tell. | Plain sentence order: "1868, 528 pages". |
| Every spine the same height | Looks like a bar chart, not a shelf. | Height comes from the cover's real aspect ratio (taller covers are taller books), clamped. Real data, not random. |

## 9. Rejected ideas (for the record)

- **Card-catalogue drawer** as the add-book UI: charming, but it would spend boldness outside the shelf.
- **Handwriting font for marginalia:** would be a third family and gimmicky. Pencil is suggested by colour (pencil grey) and Literata italic instead.
- **Marbled end-papers** generated from the spine colour inside the boards: lovely, but it competes with the cover image on the left page. May revisit as a very subtle detail at the edges of the boards in Phase 3.
- **Wood-grain textures:** see section 8.

---

## 10. Technical plan

### Stack

Vite, React 19, TypeScript (strict), CSS Modules with tokens as CSS variables, `react-router`, `motion`, `dexie` + `dexie-react-hooks`, `tesseract.js` (dynamic import, add flow only), TipTap with a Markdown serialiser for notes, `fflate` for zip, `@fontsource-variable/archivo` and `@fontsource-variable/literata`. Tests: Vitest (+ `fake-indexeddb`) and Playwright.

Not using `colorthief` or `react-easy-crop`: a small k-means in Lab space is about 60 lines and easier to test, and `react-easy-crop` cannot do four free corners, so the crop is a custom four-handle component plus a homography warp on canvas.

### Folder structure

```
src/
  main.tsx, App.tsx            router, layout, background-location routing
  styles/
    tokens.css                 palette, type scale, spacing, motion durations
    global.css, fonts.css
  data/
    types.ts                   Book, Note, Quote, Shelf, Cover
    repository.ts              LibraryRepository interface (the seam for future sync)
    dexieRepository.ts         Dexie implementation + schema/migrations
    hooks.ts                   useBooks, useBook, useNote… (only place that touches live queries)
    seed.ts                    ~12 public-domain classics (dev and opt-in only)
  lib/
    spine/color.ts             k-means dominant colour, readability filter
    spine/contrast.ts          WCAG luminance, pick AA text colour
    spine/dimensions.ts        thickness from page count, height from cover aspect
    image/compress.ts          to about 800px long edge, WebP with JPEG fallback
    image/perspective.ts       homography and canvas warp
    ocr.ts                     lazy tesseract worker
    openLibrary.ts             search + cover URLs
    sort.ts                    date / author / title / hue
    backup/exportZip.ts, importZip.ts
  features/
    shelf/   Shelf, ShelfRow, Spine, ShelfToolbar, EmptyShelf, useShelfKeyboard
    book/    OpenBook (dialog), TitlePage, DateSlip, Rating, NotesPage, NotesEditor, QuoteList
    add/     AddBookFlow, CaptureStep, CornerCrop, IdentifyStep, DetailsForm
  ui/        Button, IconButton, Field, Toast (undo), Dialog focus trap
tests/
  unit/      color, contrast, dimensions, sort, backup round-trip
  e2e/       smoke.spec.ts (add → shelf → open → edit note → close)
```

### Data and state flow

- Components never import Dexie. They call hooks from `data/hooks.ts`, which talk to a `LibraryRepository`. Swapping in a sync-backed repository later changes one file.
- Live queries keep the shelf in step with IndexedDB, so saves anywhere update the shelf without manual refresh.
- **URL is the UI state:** `/?sort=color&q=wilkie` for sort and search, `/book/:id` for the open book, `/add` for the add flow. The book and add routes render over the shelf (background-location pattern), so the shelf stays mounted and the shared-layout animation has both ends. A cold load of `/book/:id` renders the shelf underneath and opens the book without the flight.
- Cover blobs become object URLs through one small cache that revokes them when unused; spines don't load covers at all (they only need colours), so the 300-book shelf stays light.
- Notes autosave with an 800ms debounce, plus on close and on `visibilitychange`.
- Keyboard: the shelf is one roving-tabindex group (Tab enters it once; arrows move along and between rows; Home/End; Enter/Space opens). The open book is a `role="dialog"` with a focus trap, returning focus to its spine on close.

### Spine maths (to unit test in Phase 1)

- **Colour:** downscale to 64px, k-means (k=5) in Lab, drop near-white and near-transparent clusters, prefer the largest cluster with chroma; fall back to the largest overall.
- **Text colour:** try the cover's other clusters first and use the first one with contrast ≥ 4.5; otherwise Wove or Graphite, whichever contrasts more.
- **Thickness:** `clamp(18, 18 + (pages − 100) × 38/900, 56)` px, so 100 pages or fewer is 18px and 1000 or more is 56px. Unknown is 32px.
- **Height:** from cover aspect ratio, clamped to 180–240px on desktop (scaled on mobile). Unknown is 210px.

---

## 11. Phase log

### Phase 1: skeleton and data (2026-12-09)

Built: Vite + React 19 + strict TypeScript, react-router, Dexie schema (v1) behind `LibraryRepository`, live-query hooks, design tokens in `src/styles/tokens.css`, self-hosted Archivo and Literata, the colour/contrast/size logic with 22 passing unit tests, a 13-book sample library, and a first static shelf to see the seeded data. Screenshots: `docs/screenshots/phase-1/`.

Decisions:
- **Open questions from Phase 0, answered with the defaults I recommended** (change any of these if you disagree):
  - Sample books load only in development, never in a production build (checked: no seed code in `dist/`). In dev, an empty library seeds itself on start; `/?empty` clears it to show the empty state; `window.myLibrary.reset()` reseeds.
  - Sample covers were downloaded once by `npm run seed:covers` into `public/seed/` and are loaded locally from there.
  - `git init` done; nothing committed yet.
  - TipTap is the plan for notes (Phase 3).
- **`coverAspect` added to `Book`.** Spine height comes from the cover's proportions, and copying that one number onto the book means the shelf never loads a cover image just to size a spine.
- **Spine text is guaranteed AA.** Order of preference: a colour from the cover itself (so a navy cover keeps its gold lettering), then Wove/Graphite, then pure white/black. Wove/Graphite alone can't guarantee 4.5:1 on mid-tones (worst case about 3.7:1), so the last fallback exists for those. A unit test sweeps about 4,900 backgrounds. In the seed, the lowest ratio is 4.7 (Little Women) and the highest 15.8.
- **Spine colour scoring:** coverage × (1 + chroma/50), with paper-white halved. Coverage still wins on purpose: a black cover gives a black spine, as in life.
- **Seed covers go through the real pipeline** (decode, k-means, compress to WebP at 800px), so the sample shelf already tests the code that photos will use.
- **Shelf construction:** every slot has the same outer height, so wrapped rows line up and one repeating gradient paints a ledge under each row, at any width, with no per-row elements.
- Filing order ignores leading "The/A/An" for title sort ("The Moonstone" files under M), as libraries do.

Known gaps, intentionally left for Phase 2: long titles truncate with an ellipsis (width-axis fitting comes next), no hover/focus or keyboard, no sort/search UI, the shelf is not a button list yet, bay shading is flat.

### Phase 2: the shelf (2026-12-09)

Built: spines as real buttons ("Title by Author"), title fitting, hover/focus pull-out, sort (date read, author, title, spine colour) with FLIP via Motion, search with fade-back, roving keyboard focus, the empty state, `?sort=` and `?q=` in the URL, `window.myLibrary.stress(n)` for load testing, and `scripts/shots.mjs` for full-resolution screenshots. 34 unit tests pass. Screenshots: `docs/screenshots/phase-2/`.

Decisions:
- **Titles fit like a book designer would set them** (`lib/spine/fitTitle.ts`): first narrow the type on Archivo's width axis (87.5 → 75 → 62.5%), then break onto two lines if the spine is thick enough, then shrink (down to 10px), and only then truncate. Measuring uses canvas `measureText` with `fontStretch`, which only offers the CSS keyword widths, so those are the three steps. None of the 13 sample titles truncate; with 120 generated books a handful do.
- **Bug found while looking:** `font-variation-settings: 'wdth' 100` on `body` silently overrode every `font-stretch` in the app (including the wordmark's 112%). Removed. The rule for the rest of the build: set width only with `font-stretch`, never with `font-variation-settings`.
- **Hover/focus pull-out:** the spine lifts 9px and tips its top towards you (`rotateX(-7deg)` in perspective, from its bottom edge), and a soft shadow appears on the back of the bay. Transform and opacity only. With reduced motion it doesn't move; the focus ring still shows.
- **Focus ring is paper-white, not violet,** on spines: violet against the dark bay is about 1.4:1, which fails the 3:1 non-text contrast rule. Elsewhere focus stays violet.
- **Keyboard:** the shelf is one Tab stop. Left/Right follow shelf order, Up/Down go to the nearest book in the row above or below (by on-screen position, since rows wrap with the window), Home/End to the ends, Enter/Space opens, `/` jumps to search. Arrows skip books that don't match a search. Positions come from `offsetLeft/Top`, so a re-sort in flight doesn't confuse them.
- **Search fades non-matches to 22%.** Nothing moves. Screen readers hear "…, not a match" on faded spines, and the status line ("2 of 13 books match") is a polite live region.
- **Colour sort:** chromatic spines by hue (red → violet), then neutrals light to dark. Lab hue, so it follows perceived colour.
- **FLIP:** each slot is a `motion.li` with `layout="position"` and a `layoutDependency` of sort + count, so it only measures when the order changes (not on every render or search keystroke). Measured in headless Chromium at 1440px: 100 books, every frame 16.7ms; 300 books, median and p95 16.7ms with one 33ms frame at the start (the reflow).

Review and polish (`ui-review` → `ui-polish`), all fixed and checked in screenshots at 1440, 768 and 390:
1. *Must:* header overflowed at 768px ("Add book" cut off). Fixed by moving Sort out of the header (see 4); the header now holds three things and switches to two rows only under 600px.
2. *Must:* the focus ring and hover shadow were painted over by the next spine (slot not positioned). Slots are positioned now and the active one rises above its neighbours.
3. *Should:* the empty state put its action under a large dark void. The line and the button now stand inside the empty bay, on the ledge. The violet button gets a faint paper edge there so it reads against the dark.
4. *Should:* the Sort label was hidden on mobile. Sort now sits in the status line above the shelf ("13 books … Sort by [Date read]"), next to what it sorts, with its label at every width.
5. *Should:* "Clear search" was a 20px text target; now 44px tall without changing the line.
6. *Should:* the header vanished while the library loaded. It now always renders; search appears once there are books.
7. *Should:* surnames fell to 8.8px on the phone shelf; floor is now 9.5px.
8. *Nice:* faded spines weren't announced; now they are (see above).
- Found during polish: the lift transform made the spine a stacking context, so its shadow darkened the cloth. The shadow moved to the slot, where it falls on the bay behind the book.
- Controls are 40px with a mouse and 44px on touch screens (`--control-h`), so the desktop header stays compact.

Not verified: real-device Safari (only Chromium so far), and screen reader output (checked through the accessibility tree, not with VoiceOver/NVDA).

### Phase 3: open book and notes (2026-12-09)

Built: `/book/:id` as a layer over the shelf, the open/close sequence, the two-page spread (phones: one full-screen page), the title page (cover, title, author, year and pages, rating, date-due slip, tags), Markdown notes in TipTap with autosave, and quotes. 37 unit tests pass. Screenshots, including frame strips of both sequences: `docs/screenshots/phase-3/`.

The sequence (`OpenBook.tsx`, `BookFlight.tsx`):
- The book is a real 3D box: its left face is the spine (same colours and lettering as on the shelf), and its front board is hinged on the left edge, with the cover outside and plain paper inside. Rotating the box 90° shows the spine; 0° shows the cover; turning the board −180° opens it.
- **Open (about 1.3s):** the spine slides out of its slot and comes forward to full size while the room dims (0.42s), turns to show its cover (0.34s), and the cover swings open into the spread (0.52s). The real pages then take over under the paper-white pages of the 3D book, which fade (0.18s). The book's slot stays empty while it's out.
- **Close:** the same steps in reverse, ending exactly in its slot, where focus returns. This happens whatever closed it: Esc, "Close book", a click outside, or the browser's Back button. The layer stays mounted through the closing animation even though the URL has already changed.
- **Phones:** the book flies and turns the same way, then the cover gives way to a full-screen page (there's no room for a spread).
- **Reduced motion:** no flight; the book cross-fades in and out in 0.2s.
- **Opened from a link** (cold load of `/book/:id`): it fades in, then flies home to its spine when closed.
- Only transforms and opacity animate. The spine face is sized from the spine's measured rectangle, so the hand-off from shelf to 3D book is seamless. That's the same idea as Motion's shared layout, done by hand because a shared layout can only morph a flat box, not turn a book in 3D. Dev only: `localStorage.slowmo = '10'` plays it ten times slower.
- The book's URL keeps `?sort` and `?q`, so the shelf behind doesn't re-sort while a book is open.

Decisions:
- **Page size comes from the reading measure, not the cover.** Pages are a large-hardcover 0.76 ratio, sized so the notes run at about 60 characters (Literata 18/1.65, `--measure`). Up to 860px tall; at 1440×900 each page is about 600 by 790px.
- **The date-due slip:** a ruled card with "Started" and "Finished", dates stamped in violet, condensed Archivo, each tilted by about a degree. Each stamp is a button that opens the native date picker (`showPicker()`), so it works with keyboard and touch, without a custom calendar.
- **Rating:** five radios drawn as violet stars, so arrow keys work natively. Choosing the current rating again clears it. The choice shows at once, without waiting for the database.
- **Notes:** TipTap with the official `@tiptap/markdown`. You write formatted text; it's stored as Markdown (ready for the Phase 5 export). There's no toolbar: Markdown shortcuts work as you type, with a one-line hint under the editor. Autosave waits for an 800ms pause (`lib/autosave.ts`, tested) and also saves when the tab is hidden and when the book closes. A note typed and closed at once still survives a reload (checked). "Saved" is a small violet stamp; a failed save says what to do.
- **The editor is loaded lazily** (`NotesEditor` chunk, 148 KB gzipped), starting the moment a book is picked, so it's there when the pages appear. The shelf's first load stays at 166 KB gzipped (without lazy-loading it was 314 KB).
- **Quotes** are separate entries, shown as italic pulled quotes with a hanging opening mark and the page number in pencil. The add form is inline; Esc cancels it without closing the book.
- **Focus:** the dialog takes focus as the book flies, then the title. Tab wraps inside the book, the shelf behind is `inert`, and closing returns focus to the spine.
- `scrollbar-gutter: stable` on `html`, so locking scroll while a book is open doesn't widen the page and move the spine the book has to fly back to.

Checked with real input in Playwright (Chromium):
- Notes saved, closed with Esc, still there after a reload (as a real heading and list).
- Back closes the book; Esc closes it; a click outside closes it; "Close book" on a phone closes it.
- Focus returns to the spine. 40 presses of Tab never left the dialog.
- Quote add, rating change and clear, arrow keys on the rating, and tags all saved.
- Reduced motion: no flying book. A link to a missing book says so.

Review and polish (`ui-review` → `ui-polish`), all fixed and checked at 1440, 768 and 390:
1. *Must:* stars (36px) and the × on tags and quotes (32px) were too small on touch screens. New token `--target-sm`, 44px on touch; measured at 44×44.
2. *Must:* the quote's × was 60% pencil (about 2.5:1); now full pencil (5.8:1).
3. *Should:* "Close book" sat on top of the dimmed header at 1440px; it now sits under the spread, bottom right.
4. *Should:* the editor reserved 12rem, leaving the Markdown hint stranded; now 6rem, and the hint follows the text.
5. *Should:* the date slip had a spare ruled line; rules are now drawn per row.
6. *Should:* the 768px sheet ran full width; content is capped at 40rem, left-aligned.
- Found while checking: after a key press the title (focused for screen readers) showed a focus ring as if it were a control. Removed for the heading only.
- New tokens: `--slip` (the card paper of the slip and quote fields) and `--target-sm`.

Not verified: Safari and Firefox (the 3D flight uses `preserve-3d` and `backface-visibility`, which they support, but I haven't seen it there), a real phone, and a real screen reader.

### Phase 4: add a book from its cover (2026-12-09)

Built: `/add` as a full-screen sheet over the shelf with three steps (Photo, Straighten, Details), in-browser OCR, the Open Library lookup, the details form, and the slide-in onto the shelf. 56 unit tests pass. Screenshots: `docs/screenshots/phase-4/`.

The flow (`features/add/`):
- **Photo:** on a phone, "Take photo" opens the camera (`capture="environment"`), and "Choose a photo" opens the gallery. On a computer: a file picker, drag-and-drop, or paste. Photos are decoded upright (EXIF) and scaled to 2000px to work on. "Type the details instead" skips straight to the form.
- **Straighten:** four corner handles (44px targets) over the photo, with the area outside the cover dimmed. Arrow keys move a focused corner (Shift for 10px).
  - A magnifier shows the corner under your finger, on the far side of the photo.
  - Crossed corners turn the outline into a dashed line, and "Straighten cover" is disabled until they're fixed.
  - "Use whole photo" skips the crop.
  - The perspective correction is a homography with bilinear sampling (`lib/image/perspective.ts`, tested), producing a flat cover up to 1200px. The OCR engine starts loading while you adjust the corners.
- **Details:** one screen.
  - Your cover stands beside a live preview of its spine (colour from the cover, lettering from what you type). Above the form: "Find it on Open Library", a search field filled in by OCR, and up to three matches standing on a little ledge. Tapping one fills title, author, year and pages, and the status line says so.
  - "None of these, I'll type it" moves you to the title. Only the title is required ("Add a title. It goes on the spine.").
  - "Finished" defaults to today, so the new book lands first on the default "Date read" shelf.
- **Onto the shelf:** the sheet fades away, then the new book slides in from the right, leaning 5°, and settles upright while its neighbours make room (a 0.6s spring with a little bounce). It's the one celebratory animation. Focus lands on its spine, where Enter opens it, and screen readers hear "Added … to your shelf." With reduced motion it fades in instead.
- **No photo:** the spine and the open book's cover get one of eight book-cloth colours, picked from the title, with the title stamped on the board.

OCR (`lib/ocr/`):
- tesseract.js 7 with the English `best_int` model, self-hosted in `/ocr`. `scripts/copy-ocr-assets.mjs` copies them from `node_modules` before `dev` and `build`. No CDN, and the photo never leaves the device. The loader is code-split (7 KB); the engine and model (about 9 MB) are fetched the first time a cover is read, then cached by the browser.
- **Three passes (450, 650, 900px).** On the 13 seed covers, small sizes read big titles and large sizes read small type ("FRANKENSTEIN" only at 600px, "The Moonstone" only at 750px and up). Each pass takes about 0.1s on a desktop CPU. Words from all passes are merged by position (IoU), keeping the more confident reading.
- **Query:** the tallest confident words, minus cover furniture ("Penguin Classics", "edition", "introduction"). Open Library requires every word to match, so the lookup falls back from 7 words to 4 to 2. Matches that share no word with the query are dropped.
- With the CPU slowed 4× (a stand-in for a mid-range phone), reading the test photo and looking it up took 2.8s.

Decisions:
- One details screen instead of separate "identify" and "confirm" steps, so you can type while OCR is still reading. OCR failing just leaves the form empty.
- A picked match fills only the main title ("Frankenstein", not "Frankenstein; or, The Modern Prometheus"), because the spine needs the short one. It stays editable.
- Rating, tags and notes aren't in the add form: they live in the open book. The form is kept short for the 30-second goal.
- Shared controls for the quiet parts of the app now live in `ui/controls.module.css` and `ui/trapTab.ts`. The book and shelf still have their own copies, to be merged in Phase 5.
- **Network:** match thumbnails come from `covers.openlibrary.org`, which redirects to Open Library's image host on `archive.org`. That's still Open Library, and no personal data is sent, but it's a second host beyond the search. If you'd rather avoid it, the matches can be shown without covers.

Checked with real input in Playwright (Chromium), using a simulated phone photo (`tests/fixtures/cover-photo.jpg`: a cover tilted in perspective on a table, with shadow and uneven light):
- **Phone (390px):** photo → drag corners → OCR reads "FRANKENSTEIN" → right match first → one tap fills the form → Add to shelf → the book slides in, takes focus, and is announced. The scripted run took 8s end to end.
- **No photo, offline:** "You're offline. Type the details below, or search again." Typed details saved with a cloth spine, and the book opened with Enter.
- **Blank photo:** "Couldn't read the cover. Type the title instead."; typing still works.
- **Keyboard:** corners move with the arrow keys. Esc and Cancel close the sheet and return focus to "Add book". Tab stays inside the sheet.
- **Reduced motion:** the new book fades in, with no slide.
- **Touch targets:** nothing in the sheet is under 44px on touch screens (390 and 768px).

Review and polish (`ui-review` → `ui-polish`), fixed and checked at 1440 and 390:
1. *Must:* focus was lost after Esc or Cancel; it now returns to "Add book".
2. *Should:* the sheet took focus away from "Choose a photo" on open.
3. *Should:* picking a match gave no feedback on a phone (the form is below the fold); the status line now confirms it.
4. *Should:* irrelevant matches (Dracula for "FRANKENSTEIN") are dropped.
5. *Should:* the step list looked like clickable tabs; the steps are now numbered, with the current number stamped in violet.
6. *Nice:* the empty spine preview said "Untitled".
- **Found while testing:**
  - The title's error text sat inside its label, which made it part of the field's name; it's now linked with `aria-describedby`.
  - Hover tints stuck after a tap on touch screens; hover styles now apply only where there's a pointer that hovers.
  - Merging OCR passes let a tiny confident letter replace the word around it ("Mary Shelley" was lost).

Not verified:
- A real phone and its camera, so the under-30-seconds goal is not yet measured by hand.
- iOS Safari: `capture`, HEIC conversion, `createImageBitmap` orientation.
- Safari and Firefox generally.
- A real screen reader.
- OCR on real photos beyond the seed covers: covers with ornate or vertical type will fail, and the fallback for that is typing.

### Phase 5: ownership and finish (2026-12-10)

Built: export and import as one .zip, edit and delete with undo, multiple shelves, and the Playwright tests. 62 unit tests and 3 end-to-end tests pass. Screenshots: `docs/screenshots/phase-5/`.

**Backup** (`lib/backup/archive.ts`, `fflate`, about 8 KB, as approved in Phase 0):
- The zip holds:
  - `library.json`: everything, and the source of truth for import;
  - `covers/<id>.webp`: images stored as they are, not recompressed;
  - `notes/<title-author>.md`: one per book, with front matter (title, author, dates, rating, tags), the notes, and the quotes as block quotes with page numbers, readable in any editor.
- "Export library" saves `my-library-YYYY-MM-DD.zip`. "Import library" asks first: "Import 13 books? … Books already on your shelf are updated with the exported version. Nothing is deleted."
- Import merges by id, so importing twice duplicates nothing. Files that aren't exports get a plain error saying what to do. A newer format version is refused.
- Both live in a quiet footer under the shelf: "Your library lives in this browser. Export it to keep a copy." The footer also shows under the empty shelf, so a cleared library can be restored.
- **Acceptance check:** export, clear the browser data, import gives back an identical library. This compares books, notes, quotes, shelves, and cover dimensions, type and bytes. It's tested three ways: in Vitest (`tests/unit/backup.test.ts`), in Playwright (`tests/e2e/backup.spec.ts`), and by hand in the browser.

**Edit and delete** (open book, foot of the title page, two quiet text buttons):
- **Edit details** swaps the title block for a form (title, author, year, pages). Esc cancels the edit without closing the book. A changed title re-letters the spine.
- **Delete book** asks first, in a native `<dialog>` with focus on Cancel: "Its notes and quotes go with it. You can undo this for a few seconds." The book then flies back to its slot as usual, and only then is removed, so the gap closes where it lived. Focus moves to the next spine, and a toast says "Deleted Dracula. Undo". Undo restores the book, its note, quotes and cover exactly (`restoreBook`). The toast stays for 8s and pauses while hovered or focused.

**Shelves:**
- The built-in "Read" shelf holds every book, so it's never listed. The seed adds "Favourites" (the 5-star books) and "To re-read".
- Each book has a "Shelves" row: one toggle per shelf (pressed means it's on it), and a "New shelf" field that creates a shelf and puts the book on it.
- On the shelf page, a "Shelf" select ("All books", or one shelf) sits next to Sort and is kept in the URL (`?shelf=`). The status line reads "4 books on Favourites. Remove this shelf". Removing asks first, and the books stay in your library. An empty shelf says how to fill it.

**Shared pieces:**
- `ui/ConfirmDialog` uses the native `<dialog>`: focus trap, Esc, an inert background, focus starting on Cancel.
- `ui/Toaster` and `ui/toast`: one slip at the bottom, graphite with an action in lamp glow (12:1).
- `--color-danger` (#A3292C, 6.6:1 on Wove) for errors and destructive buttons.

**Tests:**
- `npm run test:e2e` runs `tests/e2e/smoke.spec.ts` on desktop and phone viewports: add from the simulated phone photo (real OCR, mocked Open Library) → shelf, with the new spine focused → open → write a note → wait for "Saved" → Esc → focus back on the spine → reload → the note is there, as a heading and text.
- `backup.spec.ts` runs the acceptance check on desktop only (same code path on phone).

**Fixed along the way:**
- The dev `?empty` flag stayed in the URL, so a reload wiped the library again. It's now removed after clearing, and the tab stays empty until `myLibrary.reset()` or `myLibrary.seed()`.
- The edit form dropped under the cover (the title block's `display: grid` overrode `hidden`), was cut off on a phone, and opened scrolled away from the form.
- A closed confirmation dialog had the title "Remove the undefined shelf?" in the DOM.

**Final review** (`ui-review` → `ui-polish`, every screen at 390, 768 and 1440):
- *Must, fixed:* in the open book on touch screens, the date stamps (42px), "Add tag" (32px), "Add quote" and the quote form (40px) were under 44px. They now use the `--control-h` and `--target-sm` tokens; measured at 44px or more at 390px, with the quote form open.
- *Nice, fixed:* unticked shelf toggles kept space for their hidden tick.
- *Checked:* no horizontal scrolling at any width; Undo can be reached by Tab; dialogs start on the safe choice; Esc works in every layer (a dialog, then the edit form, then the book).

**Not done:**
- **Replacing a book's cover photo** after adding it.
- **Merging styles:** the shelf and the book still have their own copies of the button and field styles alongside `ui/controls.module.css`.
- **Bundle size:** the first load is 190 KB gzipped (fflate and the dialogs are in it); the backup code could be loaded on demand.

**Not verified:** Safari and Firefox, a real phone (camera, the 30-second goal), iOS share and download behaviour for the exported zip, and a real screen reader.

### PWA (2026-12-10, after Phase 5)

Added with `vite-plugin-pwa` (approved). Production builds only; the dev server has no service worker.
- **Installable:** manifest (name "My Library", short name "Library", standalone, Wove `#E3E5E1` background and theme), icons drawn from the favicon's three books (`scripts/make-icons.mjs` renders 192, 512, a maskable 512 with the drawing inside the safe zone, and a 180 apple-touch icon). Chrome reports no installability errors.
- **Offline:** the app shell (about 2 MB: code, fonts, icons) is precached; every route falls back to `index.html`, so `/book/:id` opens offline. The library itself was always in IndexedDB.
- **OCR offline:** the 17 MB engine isn't precached (too heavy for an install). It's cached the first time the add flow reaches the crop step, so from then on covers are read offline too. Open Library lookups stay network-only and are never cached; offline, the details form says so and manual entry works.
- **Updates ask first:** `registerType: 'prompt'`. A waiting version shows "A new version is ready. Reload / Later", a toast that stays until answered, because a silent reload could cut off a note being typed. The app checks for a new version hourly while open. On first install a quiet toast says "My Library now works offline."
- Verified on the production build (`vite preview`) at 390px: controlled by the worker, no installability errors, the offline toast, offline reload of the shelf and of a book's URL, OCR reading "FRANKENSTEIN" with the network off.
- Not verified: installing on a real phone (Android Chrome, iOS Safari's "Add to Home Screen"), and the update prompt across two real deploys.

### Tactile pass (2026-12-10)

Prompted by Stripe Press's book pages. Its site was blocked to me in both browsers, so this rests on third-party write-ups: the designer's own page, a Framer recreation of its hover, a PageProofer teardown, and Codrops on Obys Design Books. I took the patterns: books as solid objects, a pointer-following lean with a moving highlight, a colour field per book, weight in motion. I did not take its look (dark ground, gold foil, serif, sticky two-column page).

1. **Spines answer the pointer** (`shelf/useSpineTilt.ts`). One delegated listener on the shelf. The book under the pointer leans towards it: turned up to ±9° towards the pointer's side, and tipped 3–9° forward, more when you reach for the head. A soft lamp-coloured highlight (soft-light blend) slides along the cloth with the pointer. On a phone it only happens while a finger is down. It's off with reduced motion. *Revised decision:* `--lamp` was "only a faint static glow"; it now also lights the book in hand, the only place it moves.
2. **Volume.** The cloth weave was already there. New: a flat strip of page edges between the two boards shows above the head when a book tips forward, with its height following the tip. There's also a faint catchlight on every spine's head (the lamp is top-left), and keyboard focus lifts the book into the same pose.
3. **Turn the book in your hands** (`book/CoverObject.tsx`). The title page cover is now a box: front, lettered spine, page edges, top, back board. It leans towards the pointer. Dragging, or ← → (45° steps) and ↑ ↓, turns it. Let go, or Home, or leave it, and it springs back the short way round (spring stiffness 170, damping 19, one small overshoot). The focus ring stays on the cover's frame while the book turns. With reduced motion it doesn't lean, and it returns without the spring. `touch-action: pan-y`, so a vertical swipe still scrolls.
4. **Each book colours the room.** The open book's backdrop mixes 16% of its spine colour into the dusk, with a 24% glow behind the book. The close button measures 7.6:1 to 11.3:1 across all 13 seed books (AA needs 4.5:1).
5. **Weight.** A book that a re-sort moves lifts 10px, travels, and settles with a 2px rebound (0.55s). The book flying back to the shelf comes down from just above its slot, lands, rebounds a touch and settles; it never dips below the ledge.

**Performance, measured on 300 books in Chromium:**
- *First attempt:* a true 3D top face, CSS variables and `:has()` selectors. That doubled style recalculation, and a fast pointer sweep at 4× CPU dropped from 60 to 30fps.
- *Fixes, one bisected cause at a time:*
  - inline transforms written only on the three moving elements (a variable on the slot restyled everything that inherits it);
  - attribute flags on the slot instead of `:has()`;
  - the top face drawn flat and scaled by transform instead of as a 3D plane (Chrome also skips planes at exactly 90°, and `<button>` flattens 3D children);
  - `visibility` instead of `display` for the top face, so showing it needs no layout;
  - measuring a spine once on entry, reading before writing.
- *Result:* unthrottled, a sweep costs the same CPU as before. At 4× it's still about 15–20% more, from blending the highlight on the moving book. A 300-book re-sort with the lift holds 60fps median at 4×.
- The re-sort lift is detected per spine by comparing `offsetLeft`/`offsetTop` before and after, because motion's `onLayoutAnimationStart` never fired here.

**Bug found by the smoke test along the way:** when the opening sequence finished, it moved focus to the title even if you'd already tapped into your notes. On a phone that could cut off a note typed during the opening. Focus now moves to the title only if you haven't gone somewhere inside the book yourself.

**Not verified:** Safari and Firefox, a real phone's feel, and the tilt with a real trackpad.

### The evening room (2026-12-10)

You asked for the warmth of Novely, an iPhone shelf app, and sent a screen recording. Its coziness comes from:
- a dark, softly lit room with wooden shelves;
- a few objects living among the books;
- serif headings;
- shelves as tabs;
- one cream action floating at thumb height;
- the book shown big and centred on its page.

I took those patterns and drew everything myself. I didn't take its artwork, the cat and dog reading pictures, its string lights, its "Friends" tab or its AI shelf photo (that sends photos to Google, which breaks §8's "no data leaves the device").

**A revised decision.** §6 warned against "dark mode + one accent" and cream. Your request overrides that for the room, and it stays clear of the trap in three ways:
- the wall is a green plaster with a lamp glow, not flat black;
- the accent is candle light, not neon;
- the open book, sheets and dialogs stay on daylight paper. You read and write on paper, under the lamp. Violet stays the accent on paper; the room uses candle cream and lamp light.

What changed:
1. **The wall.** `--room` #1b231e, with a static mottled texture (an SVG noise tile) and a lamp glow from the upper left. Text on it: `--room-ink` (13:1) and `--room-ink-muted` (7.1:1).
2. **A walnut bookcase.** It has a top board and uprights, and a warm light strip under each board that falls off down the bay. Dark spines still read against the lit back.
3. **A trailing plant and a candle.** Two small SVGs that stand on the shelf at the start and end of the books. They're decorative only (`aria-hidden`, no focus, no motion), and the flame doesn't flicker (§6: motion only answers you). An empty shelf gets the plant, so it isn't bare.
4. **Serif display.** Literata, already our notes face, so still two families. It sets "My Library", the italic book count, the tabs and book titles.
5. **Shelves as tabs.** "All books / Favourites / To re-read" replace the shelf dropdown, underlined in lamp light.
6. **Candle pills.** On a phone, *Add book* floats at the bottom centre. It's hidden on an empty shelf, which keeps its one action. Toasts move above it.
7. **The book centre stage on a phone.** A large cover over a centred serif title. Once the book has opened, the cover turns to 18° so its spine and thickness show. It faces flat during the flight in and out, so nothing snaps.

**Considered, not done:**
- *A "When did you finish?" step:* Finished already defaults to today, so the step would only add a tap.
- *Ambient sounds* (rain, fire): these need audio files and a setting. Worth doing later if you want them.
- *Barcode scanning:* fast where it works, but Safari on the iPhone has no built-in barcode reader. It would need a library, so I'd ask first.

### Safari check, backups, reading status, quotes from photos (2026-12-10)

**Safari's engine (WebKit) in the test suite.** Playwright now has an `iphone` project.
- *Setup:* it needs `npx playwright install webkit`. On this machine WebKit also needed three system libraries (`libavif16`, `libgav1-1`, `libyuv0`). They aren't installed system-wide: their Ubuntu packages were unpacked into Playwright's WebKit folder.
- *What it found:* Safari refuses to store Blobs in IndexedDB in private windows. Saving a book failed there, and the dev seed left the page blank.
- *The fix:* covers are now stored as bytes plus a type, inside the storage layer only. Covers saved as Blobs still load. An error boundary replaces any future blank page with a plain message and Reload.
- *What it can't check:* this headless WebKit flattens all CSS 3D, even a textbook cube. The tilt and the turning cover stay unverified until you try them on a real iPhone.

**Backup reminder.** The library lives only on the device, so the app suggests a copy in a toast:
- with 3 or more books and none exported yet;
- after 10 new books;
- after 30 days, if anything changed.

It shows at most once a week, never over another message, and never while a book or the add sheet is open. The footer says when the last copy was made. The dates live in localStorage, beside the library rather than in it.

**Reading status.** `Book.status` is `to-read`, `reading` or `read`. It's left absent for read, so existing libraries and backups need no migration.
- *On the shelf:* Read, Reading and To read tabs sit before your own shelves. They fade at the edge on a phone, where they scroll.
- *The bookmark:* a book you're reading wears a cream ribbon sticking out of its head, the way a real one does mid-read. Screen readers hear ", reading" or ", to read" after the title.
- *On the book:* a three-way control on the title page. Starting a book fills in the start date and finishing it the finish date, only if they're empty. Nothing is erased.
- *Adding a book:* the add form asks the same question, and the date fields follow the answer (none for To read).

**A quote from a photo of the page.** In the quote form, *Read from a photo* opens the camera.
- *Reading:* the page is read on the device by the same engine as covers. It uses its layout mode for dense text, at 1500px, in about 1s.
- *Choosing:* each line becomes a toggle. Chosen lines get a violet bar like a pencil bracket in the margin.
- *Clean-up:* *Use 3 lines* joins them and mends words hyphenated at line breaks. A page number standing alone in the top or bottom margin fills in the page.
- *Limit:* a single-digit page number is often missed by the engine, so you type it.
- *Considered:* choosing text by dragging across words. It's fiddly with a thumb and hard to make accessible, whereas toggling lines works with touch, mouse and keyboard alike.

### Your year, your own order, sound for reading (2026-12-10)

**Your year in books** (`/year/:year`, from "Your 2026" beside the sort control).
- *What it shows:* the year set large in Literata; the books you finished in a small walnut case, one bay per month; a short ledger of what stood out (favourite, longest, shortest, most-read author, busiest month); and the latest quote you saved from those books.
- *Honest numbers:* it counts only books marked Read with a finish date that year, and it says how many had no page count rather than guessing. A highlight that would say nothing (a "busiest month" with one book) is left out.
- *Moving around:* a book opened from the year closes back to it, with focus on its spine. Esc returns to the shelf; the arrows step between years.
- *Considered:* a chart of books per month. The case with real spines says the same thing, and it looks like your shelf, not a dashboard.

**Your order.** A sort option for arranging the shelf by hand.
- *Pointer:* drag a book with the mouse. On a phone, press and hold, then drag, so a swipe still scrolls. The book comes into your hand, its place goes faint, a line of lamp light marks where it will go, and the others make room with the re-sort lift. Esc puts it back.
- *Keyboard:* Alt + Left/Right moves the focused book, and the new place is announced.
- *Filtered views:* on a tab, shelf or search, a move goes next to the visible neighbour and applies to the whole library's order.
- *Storage:* `Book.shelfOrder`, written in one transaction by `arrangeBooks()`. Arranging isn't an edit, so it doesn't change `updatedAt` or trigger the backup reminder. Books not yet placed stand first, newest first, so a new book is easy to find.
- *Considered:* motion's `Reorder` component. It handles one axis only, and the shelf wraps into rows.

**Sound for reading.** Rain or a fireplace, from the footer.
- *How it's made:* generated with Web Audio from shaped noise, so there's nothing to download or license. Rain is pink-noise hiss, a light low wash and scattered drops; the fire is a slowly breathing low roar with crackles and the odd pop.
- *Behaviour:* nothing plays until pressed; it fades in and out, and keeps playing while a book is open.
- *Considered:* recorded loops. They sound richer, but they'd add megabytes to an offline app and need licences.

**The wall.** Chromium doesn't stitch SVG noise tiles, so the plaster showed a seam every 500px. The noise is now a 32 KB image made from periodic waves, which joins at its edges by construction.

### Find a book without photographing it (2026-12-10)

The add sheet now opens on **Find your book**, with three ways in:
- **Search:** title, author or ISBN.
- **Scan the barcode.**
- **Photograph the cover:** the existing photo, straighten and read path.

The step indicator shows *Find → Details*, or *Find → Straighten → Details* for a photo. "Type the details yourself" stays at the bottom for books Open Library doesn't have.

- **ISBNs** are checked before anything is sent. Hyphens, spaces and ISBN-10s are accepted and turned into ISBN-13. A mistyped one says so instead of searching for the wrong book. A valid one searches `isbn:` and fills in the details straight away, since an ISBN names one edition.
- **Covers come with the book.** Picking a match without a photo downloads its cover, the edition's own when found by ISBN, so the spine gets its real colour and the open book its real cover. This adds image requests to `covers.openlibrary.org`, which redirects to the Internet Archive (it runs Open Library). Nothing about you is sent beyond which cover to fetch.
- **Scanning:**
  - *Reading:* the live camera reads EAN-13 barcodes on the device. It uses the browser's own reader where there is one (Chrome on Android); otherwise it uses `barcode-detector`, which is ZXing compiled to WebAssembly. The user approved this dependency.
  - *Loading:* the engine (946 KB, about 400 KB gzipped) is copied to `public/scan` at build time, like the OCR files. It loads only when Scan is tapped, never from a CDN, and is cached for offline use after the first scan.
  - *Choosing the right code:* only 978/979 codes count. Another barcode gets a hint to look for the one starting 978 or 979.
  - *Without a live camera:* if the camera is unavailable or blocked, the same reader takes a photo of the barcode instead.
  - *Tested:* the live camera was tried with Chromium's fake webcam and the real Open Library. The barcode was read about 2 s after it came into view, the details were filled in at once, and the cover appeared about 3.5 s later. The camera stops when you leave the screen.
- **Considered:**
  - *Searching while you type:* it would send half-typed queries to Open Library, so search waits for the button or Enter.
  - *Google Books:* it has more covers, but it needs an API key for reliable use and would be a second outside service.

### Search what you wrote, year shelves, spine photos, dressing the shelf (2026-12-11)

**Search inside notes and quotes.** The shelf's search also looks in what you wrote. Every word must appear in the same note or quote; case, accents and Markdown marks don't matter.
- *On the shelf:* books found that way stay lit.
- *Under the shelf:* "In your notes and quotes" shows the book, whether it's a quote (with its page) or a note, and a short excerpt with the words underlined in lamp light. Each result opens its book.
- *Cost:* notes are read only while a search is typed.
- *Considered:* putting the results above the shelf. The shelf would jump with every letter typed.

**Year shelves.** A tab for each year you finished books in, after the reading statuses (`?shelf=2026`). Each holds that year's finished books, works itself out from the finish dates, and links to its year page.

**Spine photos.** "Photograph the spine" on the open book.
- *Steps:* take the photo, frame it with the same four-corner tool (starting from a narrow band down the middle), then check it standing beside its cloth spine before keeping it.
- *Upright:* a spine photographed lying down is turned upright the way English spines read, with "Turn it upside down" for the rare wrong guess.
- *On the shelf:* the photo replaces the cloth and lettering, while the sheen and shadow stay, so it sits among cloth spines without looking pasted on. The photo's proportions set the thickness (14–64 px), and the 3D book on the open page wears it too.
- *Storage:* it's kept like a cover (about 600 px tall), so backups, delete and undo carry it.

**Dressing the shelf.** "Your shelf" in the footer.
- *Wood:* walnut, oak or ebonised, set as variables on the shelf only. The year page's case stays walnut, keeping its checked contrast.
- *Objects:* one for each end, from a plant, a candle, a mug of tea, a reading lamp, a brass bookend, a stack of books, or nothing. Objects with a side turn to suit their end: the lamp's light and the bookend's face towards the books, the mug's handle away.
- *Storage:* kept in localStorage as a preference of this browser, not library data.
- *Considered:* dragging objects around in an edit mode, as Novely does. Two ends covers most of the charm without a second drag system on the shelf.

**Fixed along the way:** Esc pressed while a book was still flying open was lost, because focus only moves into the book once it lands. While opening, the book now also listens on the window. The year test caught it, failing only when the machine was busy.
