import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import type { ReadingStatus } from '../../data/types';
import { StatusPicker } from '../book/StatusPicker';
import { samplePixels } from '../../lib/image/canvas';
import { buildQueries } from '../../lib/ocr/query';
import { readCover } from '../../lib/ocr/readCover';
import { downloadCover } from '../../lib/image/downloadCover';
import { toIsbn13 } from '../../lib/isbn';
import { coverCandidates, coverUrl, searchOpenLibrary, SearchError, type BookMatch } from '../../lib/openLibrary';
import { clothFor } from '../../lib/spine/clothColor';
import { spineHeight } from '../../lib/spine/dimensions';
import { pickSpineColors } from '../../lib/spine/color';
import controls from '../../ui/controls.module.css';
import { SpinePreview } from '../shelf/SpinePreview';
import type { NewBookDetails } from './saveBook';
import styles from './DetailsStep.module.css';

interface Props {
  /** your photo of the cover, straightened */
  cover: HTMLCanvasElement | null;
  /** search for this straight away (a typed search or a scanned ISBN) */
  initialQuery?: string;
  onBack: () => void;
  /** the cover to keep: your photo, or the one fetched from Open Library */
  onSave: (details: NewBookDetails, cover: HTMLCanvasElement | null) => Promise<void>;
}

type Lookup =
  | { status: 'idle' }
  | { status: 'reading'; progress: number }
  | { status: 'searching'; query: string }
  | { status: 'found'; matches: BookMatch[] }
  | { status: 'none'; message: string };

const CANT_READ = 'Couldn’t read the cover. Type the title instead.';
const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local
const int = (s: string) => {
  const n = Number.parseInt(s, 10);
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

/** Identify (OCR → Open Library matches) and the details form, on one screen. */
export function DetailsStep({ cover: photoCover, initialQuery, onBack, onSave }: Props) {
  const id = useId();
  const [lookup, setLookup] = useState<Lookup>({ status: 'idle' });
  const [search, setSearch] = useState(initialQuery ?? '');
  /** Without a photo, the picked match's cover comes from Open Library. */
  const [fetched, setFetched] = useState<{ key: string; canvas: HTMLCanvasElement | null } | null>(null);
  const coverAbort = useRef<AbortController | null>(null);
  const searchTouched = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [year, setYear] = useState('');
  const [pages, setPages] = useState('');
  const [started, setStarted] = useState('');
  const [finished, setFinished] = useState(today);
  const [readStatus, setReadStatus] = useState<ReadingStatus>('read');
  /** The dates follow the status: a book to read has none, one you're reading has no end yet. */
  const chooseStatus = (s: ReadingStatus) => {
    setReadStatus(s);
    if (s === 'read') setFinished((f) => f || today());
    if (s === 'reading') {
      setStarted((v) => v || today());
      setFinished('');
    }
    if (s === 'to-read') {
      setStarted('');
      setFinished('');
    }
  };
  const [picked, setPicked] = useState<BookMatch | null>(null);
  const [titleError, setTitleError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  /** Searches each query in turn until one finds something. */
  const runSearch = async (query: string | string[]) => {
    const queries = (Array.isArray(query) ? query : [query]).map((q) => q.trim()).filter(Boolean);
    if (queries.length === 0) return;
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    setLookup({ status: 'searching', query: queries[0]! });
    try {
      let matches: BookMatch[] = [];
      for (const q of queries) {
        matches = await searchOpenLibrary(q, ac.signal);
        if (ac.signal.aborted) return;
        if (matches.length) {
          if (q !== queries[0] && !searchTouched.current) setSearch(q);
          break;
        }
      }
      // An ISBN names one edition: fill it in straight away.
      if (matches.length && toIsbn13(queries[0]!)) pick(matches[0]!);
      setLookup(
        matches.length
          ? { status: 'found', matches }
          : { status: 'none', message: 'Nothing on Open Library matches. Change the search, or type the details below.' },
      );
    } catch (e) {
      if (ac.signal.aborted) return;
      const why = e instanceof SearchError ? e.message : 'Open Library didn’t answer.';
      setLookup({ status: 'none', message: `${why} Type the details below, or search again.` });
    }
  };

  // Read the cover, then look it up; or start from the search we were given.
  useEffect(() => {
    if (!photoCover) {
      if (initialQuery) void runSearch(initialQuery);
      else searchRef.current?.focus({ preventScroll: true });
      return () => {
        abortRef.current?.abort();
        coverAbort.current?.abort();
      };
    }
    const cover = photoCover;
    let live = true;
    setLookup({ status: 'reading', progress: 0 });
    readCover(cover, (p) => live && setLookup((l) => (l.status === 'reading' ? { status: 'reading', progress: p } : l)))
      .then((words) => {
        if (!live) return;
        const queries = buildQueries(words);
        if (!searchTouched.current) setSearch(queries[0] ?? '');
        if (queries.length) void runSearch(searchTouched.current ? search : queries);
        else setLookup({ status: 'none', message: CANT_READ });
      })
      .catch(() => live && setLookup({ status: 'none', message: CANT_READ }));
    return () => {
      live = false;
      abortRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photoCover]);

  const fetchCover = (m: BookMatch | null) => {
    coverAbort.current?.abort();
    if (photoCover || !m) {
      setFetched(null);
      return;
    }
    const ac = new AbortController();
    coverAbort.current = ac;
    setFetched({ key: m.key, canvas: null });
    void downloadCover(coverCandidates(m), ac.signal).then((canvas) => {
      if (!ac.signal.aborted) setFetched({ key: m.key, canvas });
    });
  };

  const pick = (m: BookMatch) => {
    setPicked(m);
    fetchCover(m);
    setTitle(mainTitle(m.title));
    setAuthor(m.author ?? '');
    setYear(m.year ? String(m.year) : '');
    setPages(m.pageCount ? String(m.pageCount) : '');
    setTitleError(false);
  };

  const noneOfThese = () => {
    setPicked(null);
    fetchCover(null);
    titleRef.current?.focus();
  };

  // Spine colours come from the cover; books without one get a cloth colour.
  const cover = photoCover ?? fetched?.canvas ?? null;
  const coverLoading = !photoCover && !!fetched && !fetched.canvas && !!picked && coverCandidates(picked).length > 0;
  const coverColors = useMemo(() => (cover ? pickSpineColors(samplePixels(cover)) : null), [cover]);
  const coverSrc = useObjectUrl(cover);
  const narrow = useNarrow();
  const scale = narrow ? 0.7 : 1;
  const preview = {
    title: title.trim(),
    author: author.trim(),
    pageCount: int(pages),
    coverAspect: cover ? cover.width / cover.height : undefined,
    ...(coverColors ?? clothFor(title.trim() || 'Untitled')),
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setTitleError(true);
      titleRef.current?.focus();
      return;
    }
    setSaving(true);
    setSaveError('');
    try {
      await onSave({
        title: title.trim(),
        author: author.trim(),
        year: int(year),
        pageCount: int(pages),
        openLibraryKey: picked ? picked.key : undefined,
        isbn: picked?.isbn,
        status: readStatus === 'read' ? undefined : readStatus,
        dateStarted: started || undefined,
        dateFinished: finished || undefined,
      }, cover);
    } catch {
      setSaving(false);
      setSaveError('Couldn’t save the book. Try again.');
    }
  };

  const status =
    lookup.status === 'reading'
      ? 'Reading the cover…'
      : lookup.status === 'searching'
        ? `Looking up “${lookup.query}”…`
        : lookup.status === 'found'
          ? picked
            ? coverLoading
              ? 'Filled in from Open Library. Fetching the cover…'
              : 'Filled in from Open Library. Check the details, then add it to your shelf.'
            : 'Pick the right one to fill in the details.'
          : lookup.status === 'none'
            ? lookup.message
            : 'Search by title, author or ISBN to fill in the rest.';

  return (
    <form className={styles.details} onSubmit={submit} noValidate>
      <div className={styles.grid}>
        {cover && (
          <aside className={styles.coverCol} aria-label={photoCover ? 'Your cover' : 'Cover'}>
            <div className={styles.standing}>
              {coverSrc && (
                <img
                  className={styles.cover}
                  src={coverSrc}
                  alt={photoCover ? 'Your straightened cover' : 'Cover from Open Library'}
                  style={{ height: Math.round(spineHeight(preview.coverAspect) * scale) }}
                />
              )}
              <SpinePreview book={preview} scale={scale} />
            </div>
            <p className={styles.caption}>
              {photoCover ? 'The spine takes its colour from the cover.' : 'Cover from Open Library. The spine takes its colour from it.'}
            </p>
          </aside>
        )}

        <div className={styles.main}>
          <section className={styles.lookup} aria-labelledby={`${id}-find`}>
            <h3 id={`${id}-find`} className={styles.heading}>
              Find it on Open Library
            </h3>
            <div className={styles.searchRow}>
              <label htmlFor={`${id}-q`} className="visually-hidden">
                Search by title, author or ISBN
              </label>
              <input
                ref={searchRef}
                id={`${id}-q`}
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                placeholder="Title, author or ISBN"
                value={search}
                onChange={(e) => {
                  searchTouched.current = true;
                  setSearch(e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void runSearch(search);
                  }
                }}
              />
              <button type="button" className={controls.secondary} onClick={() => void runSearch(search)}>
                Search
              </button>
            </div>
            <p className={styles.status} role="status" data-tone={lookup.status === 'none' ? 'warn' : undefined}>
              {status}
            </p>
            {lookup.status === 'reading' && (
              <div className={styles.progress} aria-hidden="true">
                <span style={{ transform: `scaleX(${Math.max(0.04, lookup.progress)})` }} />
              </div>
            )}
            {lookup.status === 'found' && (
              <>
                <ul className={styles.matches}>
                  {lookup.matches.map((m) => (
                    <li key={m.key}>
                      <button
                        type="button"
                        className={styles.match}
                        aria-pressed={picked?.key === m.key}
                        onClick={() => pick(m)}
                      >
                        <span className={styles.matchCover}>
                          <MatchCover coverId={m.coverId} isbn={m.isbn} />
                        </span>
                        <span className={styles.matchTitle}>{m.title}</span>
                        <span className={styles.matchMeta}>{[m.author, m.year].filter(Boolean).join(', ')}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                <button type="button" className={controls.text} onClick={noneOfThese}>
                  None of these, I’ll type it
                </button>
              </>
            )}
          </section>

          <fieldset className={styles.fields}>
            <legend className={styles.heading}>Details</legend>
            <div className={`${controls.field} ${styles.wide}`}>
              <label htmlFor={`${id}-title`}>Title</label>
              <input
                ref={titleRef}
                id={`${id}-title`}
                value={title}
                autoComplete="off"
                aria-invalid={titleError || undefined}
                aria-describedby={titleError ? `${id}-title-err` : undefined}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (e.target.value.trim()) setTitleError(false);
                }}
              />
              {titleError && (
                <span id={`${id}-title-err`} className={controls.error}>
                  Add a title. It goes on the spine.
                </span>
              )}
            </div>
            <label className={`${controls.field} ${styles.wide}`}>
              Author
              <input value={author} autoComplete="off" onChange={(e) => setAuthor(e.target.value)} />
            </label>
            <label className={controls.field}>
              Year
              <input value={year} inputMode="numeric" pattern="[0-9]*" onChange={(e) => setYear(e.target.value)} />
            </label>
            <label className={controls.field}>
              Pages
              <input value={pages} inputMode="numeric" pattern="[0-9]*" onChange={(e) => setPages(e.target.value)} />
            </label>
            <div className={styles.wide}>
              <StatusPicker value={readStatus} onChange={chooseStatus} />
            </div>
            {readStatus !== 'to-read' && (
              <label className={controls.field}>
                Started
                <input type="date" value={started} max={finished || undefined} onChange={(e) => setStarted(e.target.value)} />
              </label>
            )}
            {readStatus === 'read' && (
              <label className={controls.field}>
                Finished
                <input type="date" value={finished} min={started || undefined} onChange={(e) => setFinished(e.target.value)} />
              </label>
            )}
          </fieldset>
        </div>
      </div>

      <div className={styles.actions}>
        <button type="button" className={controls.secondary} onClick={onBack}>
          Back
        </button>
        <span className={styles.spacer} />
        {saveError && (
          <p className={controls.error} role="alert">
            {saveError}
          </p>
        )}
        <button type="submit" className={controls.primary} disabled={saving}>
          {saving ? 'Adding…' : 'Add to shelf'}
        </button>
      </div>
    </form>
  );
}

/** "Frankenstein; or, The Modern Prometheus" -> "Frankenstein": spines need the short title. */
export function mainTitle(title: string): string {
  const main = title.split(/\s*[:;]\s*/)[0]!.trim();
  return main.length >= 2 ? main : title;
}

function useObjectUrl(canvas: HTMLCanvasElement | null): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!canvas) return;
    let made: string | undefined;
    let live = true;
    canvas.toBlob(
      (b) => {
        if (!b || !live) return;
        made = URL.createObjectURL(b);
        setUrl(made);
      },
      'image/jpeg',
      0.85,
    );
    return () => {
      live = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [canvas]);
  return url;
}

/** Found by ISBN, the edition's own cover; otherwise the work's, as Open Library lists it. */
function MatchCover({ coverId, isbn }: { coverId?: number; isbn?: string }) {
  const sources = [
    ...(isbn ? [`https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg?default=false`] : []),
    ...(coverId ? [coverUrl(coverId, 'M')] : []),
  ];
  const [failed, setFailed] = useState(0);
  const src = sources[failed];
  if (!src) return <span className={styles.noCover}>No cover</span>;
  return <img src={src} alt="" onError={() => setFailed((n) => n + 1)} />;
}

function useNarrow(): boolean {
  const query = '(max-width: 760px)';
  const [narrow, setNarrow] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setNarrow(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return narrow;
}
