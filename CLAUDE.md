# Build brief: "My Library": a personal bookshelf with reading notes

> How to use this file: put it in the root of an empty project folder as `CLAUDE.md` (or paste it as your first message in Claude Code), then say: **"Read the brief and start with Phase 0."**

---

## 1. What we are building

A personal, local-first web app that works like a real bookshelf for the books I have read.

- I add a book by **photographing or uploading its cover**. The book then appears on my shelf.
- The shelf shows books **spine-out**, like a physical shelf. Each spine's color and thickness come from the real book.
- When I **pick a book**, it slides off the shelf and opens. Inside are the **notes** I wrote about it: thoughts, quotes, a rating, and the dates I read it.
- It should feel like a crafted object, not like a CRUD dashboard. The shelf interaction is the centerpiece of the whole product.

**Audience:** me (one user). Desktop first, and it must also work on my phone, because that is where I photograph covers.

**The app's main job:** make adding a book quick (under 30 seconds from photo to shelf) and make coming back to my notes enjoyable.

---

## 2. How to work (read before writing code)

You are acting as a senior front-end engineer and a design lead together.

1. **Use the installed skills. Do not skip them.**
   - **`frontend-design`**: load it **before** any UI code. Follow its process: write a design plan (palette, type, layout wireframes, principles), review the plan against this brief, revise anything that looks generic, and only then build.
   - **`ui-review`** (from `ui-design-review`): run it on each finished screen at the end of Phases 2, 3 and 4.
   - **`ui-polish`**: use it to fix the issues `ui-review` finds, then check the rendered result again.
   - If one of these skills is not installed, tell me which one is missing and continue using its principles as written here.
2. **Work in phases** (section 7). Finish one phase, show me the result (screenshots, or the dev server running), and wait for my "go" before starting the next.
3. **Look at what you build.** Take screenshots of the running app (Playwright or the browser) at desktop width (1440px) and mobile width (390px) before saying a phase is done.
4. **Keep a `DESIGN_NOTES.md`** with the design plan, the decisions you made and why, and any ideas you rejected. Update it every phase.
5. **Ask me before** adding a backend, accounts, paid APIs, or any dependency heavier than the stack in section 5.

---

## 3. Core features

### 3.1 Add a book from its cover
- On phone: open the camera directly (`<input type="file" accept="image/*" capture="environment">`). On desktop: drag-and-drop or a file picker.
- **Crop and straighten** step: drag four corners to fit the cover, then flatten it with a perspective correction so it becomes a clean rectangle.
- **Find the book's details** (title, author, page count, year), in this order:
  1. Read the text on the cover with in-browser OCR (`tesseract.js`) and use it to search the **Open Library Search API** (`https://openlibrary.org/search.json?q=...`). It is free and needs no key.
  2. Show the top 3 matches as choices, with their covers, so I can confirm with one tap.
  3. Always allow manual entry and a "skip for now" option. OCR will often fail, and that must never block me.
- **Get the spine color** from the cover: sample the image on a canvas and choose a dominant, readable color (e.g. with `colorthief` or a small k-means). Keep a second color for the spine text, chosen to meet WCAG AA contrast against the spine.
- **Get the spine thickness** from the page count, clamped to a sensible range (for example 18–56px). Use a medium default when the page count is unknown.
- When I save, the new book **slides into its place** on the shelf. This is the one celebratory animation in the app.

### 3.2 The bookshelf
- Books stand spine-out on shelf rows. Rows wrap responsively, so the number of books per row depends on screen width.
- Spine shows the title (rotated, as on real books) and the author's surname. Long titles shrink or truncate gracefully.
- **Hover/focus:** the book tilts or pulls out slightly, so you can see which one you are on.
- **Sort** by: date read (default), author, title, spine color (a rainbow shelf). The **re-sort is animated**: books move to their new positions (FLIP technique) instead of jumping.
- **Search** by title or author. Books that don't match fade back; matches stay in place.
- Optional: **multiple shelves** (e.g. "2026", "Favourites", "To re-read"). The data model should allow it from the start, even if the UI comes later.
- **Empty state:** an empty shelf with a single clear action, "Add your first book". No placeholder books.

### 3.3 Open a book → my notes
- Selecting a book (click, tap, or Enter/Space on the focused spine) plays one choreographed sequence: the book **comes off the shelf, turns to show its cover, and opens** into a two-page spread.
  - **Left page:** the cover image, title, author, year, dates read, rating, and tags.
  - **Right page:** my notes.
- **Notes editor:** Markdown, with live preview or WYSIWYG (e.g. `TipTap`, or `CodeMirror 6` plus a Markdown renderer). Autosave with a quiet "Saved" indicator.
- **Quotes** are their own entries (text + page number) and display as pulled quotes, separate from the free-form notes.
- Close with Esc, a close button, or by clicking outside the book. The book goes back to its exact place on the shelf.
- The URL changes when a book is open (`/book/:id`) so the back button works and I can link to a book.

### 3.4 Data, ownership, backup
- Store everything **locally in the browser** in IndexedDB (via `Dexie`). Keep cover images as Blobs, compressed to about 800px on the long edge (WebP or JPEG).
- **Export** the whole library to a single `.zip` (JSON + cover images + one `.md` file per book's notes). **Import** from that zip.
- Edit and delete a book. Deleting asks for confirmation and offers "Undo" for a few seconds.

---

## 4. Data model (starting point)

```ts
interface Book {
  id: string;              // uuid
  title: string;
  author: string;
  year?: number;
  pageCount?: number;
  openLibraryKey?: string;
  coverBlobId: string;     // -> covers table
  spineColor: string;      // hex
  spineTextColor: string;  // hex, AA contrast with spineColor
  shelfIds: string[];
  dateStarted?: string;    // ISO date
  dateFinished?: string;
  rating?: 1 | 2 | 3 | 4 | 5;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

interface Note   { bookId: string; markdown: string; updatedAt: string; }
interface Quote  { id: string; bookId: string; text: string; page?: number; createdAt: string; }
interface Shelf  { id: string; name: string; order: number; }
interface Cover  { id: string; blob: Blob; width: number; height: number; }
```

---

## 5. Tech stack

- **Vite + React + TypeScript**, strict mode.
- **Styling:** CSS Modules or vanilla-extract with design tokens as CSS variables. No component kit (MUI, shadcn and the like): the look must be custom.
- **Motion:** `motion` (Framer Motion), for shared-layout transitions (book: shelf → open → shelf) and the FLIP re-sort.
- **Storage:** `Dexie` (IndexedDB). **OCR:** `tesseract.js`, loaded lazily only when adding a book. **Crop:** a small custom four-corner crop component, or `react-easy-crop` plus your own perspective transform.
- **Routing:** `react-router`.
- **Testing:** Vitest for logic (spine color, contrast, thickness, import/export). One Playwright smoke test for add → shelf → open → edit note → close.
- Optional later: make it a **PWA** (installable, works offline), since it is local-first anyway.

---

## 6. Design direction

The `frontend-design` skill is in charge of the final visual identity. These are the constraints and the spirit of the brief:

- **Subject matter is the source of the style:** real bookshelves, cloth and paper spines, the end-papers inside a hardcover, library stamps, pencil marginalia, the light of a reading lamp. Get the palette, textures and type from that world.
- **Spend the boldness in one place: the shelf and the book-opening moment.** Everything else (header, search, forms, add-book flow) stays quiet and disciplined so it doesn't compete.
- **The spines are the color.** The covers bring dozens of colors, so the surrounding UI palette should be restrained and let them sing. The shelf material (wood, painted metal, paper, whatever you choose) must work behind any mix of spine colors.
- **Avoid the generic AI-design defaults** listed in the skill: specifically the cream background + serif + terracotta accent, the dark mode + one neon accent, the identical rounded cards with soft grey shadows, and all-caps eyebrow labels. A "library app" will pull hard towards cream-and-serif, so resist it deliberately and say in `DESIGN_NOTES.md` what you chose instead and why.
- **Typography:** at most two families, clearly different. The notes page is for long-form reading and writing, so give it a comfortable measure (about 60–75 characters), generous leading, and a real typographic scale.
- **Motion:** apart from the add-book slide-in and the open/close sequence, motion only responds to what I do. No scroll-triggered fade-ins. Respect `prefers-reduced-motion`: then the book cross-fades open instead of flying.
- **Copy:** plain, sentence case, action-named buttons ("Add book", "Save notes", "Export library"). Errors say what happened and what to do ("Couldn't read the cover. Type the title instead.").

Before building, show me the **design plan**: 4–6 named hex colors, the typefaces and their roles, ASCII wireframes of the shelf and the open book, and 3–5 principles. Include what you changed after reviewing it against this brief.

---

## 7. Phases and acceptance criteria

**Phase 0: Plan (no code)**
- Load `frontend-design`. Produce the design plan (section 6) and a short technical plan (folder structure, key components, state flow).
- ✅ Done when I approve the plan.

**Phase 1: Skeleton and data**
- Vite project, routing, Dexie schema, seed script with ~12 sample books (public-domain classics with Open Library covers), design tokens in CSS.
- ✅ The app runs with `npm run dev`. Seeded data loads. Unit tests for spine color, contrast and thickness pass.

**Phase 2: The shelf**
- Responsive shelf, spines generated from the data, hover/focus pull-out, sort with FLIP animation, search, empty state.
- Run `ui-review` → `ui-polish` on the shelf.
- ✅ The shelf looks finished at 1440px and 390px. All books can be reached with the keyboard (Tab/arrow keys). Re-sorting animates smoothly with ~100 books.

**Phase 3: Open book + notes**
- Shared-layout open/close animation, two-page spread, Markdown notes with autosave, quotes, rating, dates, `/book/:id` route.
- Run `ui-review` → `ui-polish` on the open book.
- ✅ I can open any book, write notes, close it, reload the page, and find my notes. Esc and the back button both close it. Reduced motion is respected.

**Phase 4: Add a book from a cover**
- Camera/upload → four-corner crop → OCR → Open Library matches → confirm/edit → save → slide-in animation.
- Run `ui-review` → `ui-polish` on the add-book flow, on mobile especially.
- ✅ From my phone, photographing a real book puts it on the shelf in under 30 seconds. If OCR finds nothing, manual entry still works smoothly.

**Phase 5: Ownership and finish**
- Export/import zip, edit/delete with undo, multiple shelves (if time), PWA (optional), Playwright smoke test.
- Final full `ui-review` across all screens. Fix everything rated high priority.
- ✅ Exporting, clearing the browser data and importing gives back an identical library.

---

## 8. Quality floor (always, not a phase)

- Keyboard: every action works without a mouse. Focus is always visible. The open book traps focus and returns it to the spine when closed.
- Screen readers: each spine is a button labelled "Title by Author". The open book is a dialog with a proper heading.
- Contrast: spine text and UI text meet WCAG AA.
- Performance: the shelf stays smooth with 300+ books (lazy-load cover images, use only `transform` and `opacity` for animations). OCR is code-split so it doesn't slow the first load.
- No data ever leaves the device, except Open Library search queries.

## 9. Out of scope (for now)

Accounts, cloud sync, social features, Goodreads import, AI-written summaries of my notes. Keep the architecture open to sync later: a storage layer behind an interface, not Dexie calls inside components.
