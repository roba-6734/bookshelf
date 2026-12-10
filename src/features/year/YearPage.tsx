import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useBooks } from '../../data/hooks';
import { library } from '../../data/library';
import type { Book, Quote } from '../../data/types';
import { formatDay } from '../../lib/dates';
import { readingYears, summariseYear } from '../../lib/yearInBooks';
import { SpinePreview } from '../shelf/SpinePreview';
import { trapTab } from '../../ui/trapTab';
import styles from './YearPage.module.css';

const MONTHS = Array.from({ length: 12 }, (_, m) =>
  new Intl.DateTimeFormat(undefined, { month: 'short' }).format(new Date(2026, m, 1)),
);
const MONTH_LONG = Array.from({ length: 12 }, (_, m) =>
  new Intl.DateTimeFormat(undefined, { month: 'long' }).format(new Date(2026, m, 1)),
);
const YEAR_SCALE = 0.6; // keep in step with .bay height in the CSS
const num = new Intl.NumberFormat();
const plural = (n: number, one: string, many = `${one}s`) => `${num.format(n)} ${n === 1 ? one : many}`;

/** Your year in books: the books you finished, month by month, and what stood out. */
export function YearPage({ year }: { year: number }) {
  const books = useBooks();
  const navigate = useNavigate();
  const location = useLocation();
  const pageRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const fromShelf = !!(location.state as { fromShelf?: boolean } | null)?.fromShelf;

  const years = useMemo(() => (books ? readingYears(books) : []), [books]);
  const summary = useMemo(() => (books ? summariseYear(books, year) : undefined), [books, year]);
  const quote = useYearQuote(summary?.books);

  const close = () => (fromShelf ? navigate(-1) : navigate('/', { replace: true }));
  const goTo = (y: number) => navigate(`/year/${y}`, { replace: true, state: location.state });
  const open = (b: Book) => navigate(`/book/${b.id}`, { state: { fromYear: true } });

  // Start reading at the heading; the page behind doesn't scroll.
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [year]);
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const older = years.find((y) => y < year);
  const newer = [...years].reverse().find((y) => y > year);

  return (
    <div
      ref={pageRef}
      className={styles.page}
      role="dialog"
      aria-modal="true"
      aria-labelledby="year-heading"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !location.pathname.startsWith('/book/')) {
          e.preventDefault();
          close();
        }
        trapTab(e, pageRef.current);
      }}
    >
      <div className={styles.inner}>
        <nav className={styles.bar} aria-label="Years">
          <button type="button" className={styles.back} onClick={close}>
            <span aria-hidden="true">←</span> Back to the shelf
          </button>
          <div className={styles.years}>
            <button type="button" className={styles.step} disabled={!older} onClick={() => older && goTo(older)}>
              {older ? `‹ ${older}` : '‹'}
              <span className="visually-hidden">{older ? '' : 'No earlier year'}</span>
            </button>
            <button type="button" className={styles.step} disabled={!newer} onClick={() => newer && goTo(newer)}>
              {newer ? `${newer} ›` : '›'}
              <span className="visually-hidden">{newer ? '' : 'No later year'}</span>
            </button>
          </div>
        </nav>

        <header className={styles.hero}>
          <h1 id="year-heading" ref={headingRef} tabIndex={-1} className={styles.year}>
            {year}
            <span className={styles.subtitle}>on your shelf</span>
          </h1>
          {summary && (
            <p className={styles.lede}>
              {summary.books.length === 0
                ? `No books finished in ${year} yet. Books you mark as Read with a finish date in ${year} gather here.`
                : `You finished ${plural(summary.books.length, 'book')}${
                    summary.pages ? ` and ${plural(summary.pages, 'page')}` : ''
                  }.${summary.withoutPages ? ` (${plural(summary.withoutPages, 'book')} had no page count.)` : ''}`}
            </p>
          )}
        </header>

        {summary && summary.books.length > 0 && (
          <>
            <section aria-label="Month by month" className={styles.case}>
              <ol className={styles.months}>
                {summary.byMonth.map((list, m) => (
                  <li key={m} className={styles.month} data-empty={list.length === 0 || undefined}>
                    <div className={styles.bay}>
                      {list.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          className={styles.spineButton}
                          data-year-book={b.id}
                          aria-label={`${b.title} by ${b.author}, finished ${formatDay(b.dateFinished)}`}
                          onClick={() => open(b)}
                        >
                          <SpinePreview book={b} scale={YEAR_SCALE} />
                        </button>
                      ))}
                    </div>
                    <span className={styles.monthName}>
                      <span aria-hidden="true">{MONTHS[m]}</span>
                      <span className="visually-hidden">
                        {MONTH_LONG[m]}: {list.length ? plural(list.length, 'book') : 'none'}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            </section>

            <dl className={styles.ledger}>
              {summary.favourite && (
                <Fact term="Favourite" book={summary.favourite} detail={`${'★'.repeat(summary.favourite.rating!)}`} />
              )}
              {summary.longest && (
                <Fact term="Longest" book={summary.longest} detail={plural(summary.longest.pageCount!, 'page')} />
              )}
              {summary.shortest && (
                <Fact term="Shortest" book={summary.shortest} detail={plural(summary.shortest.pageCount!, 'page')} />
              )}
              {summary.topAuthor && (
                <div className={styles.fact}>
                  <dt>Most read</dt>
                  <dd>
                    {summary.topAuthor.name}, {plural(summary.topAuthor.count, 'book')}
                  </dd>
                </div>
              )}
              {summary.busiestMonth && (
                <div className={styles.fact}>
                  <dt>Busiest month</dt>
                  <dd>
                    {MONTH_LONG[summary.busiestMonth.month]}, {plural(summary.busiestMonth.count, 'book')}
                  </dd>
                </div>
              )}
            </dl>

            {quote && (
              <figure className={styles.quote}>
                <figcaption className={styles.quoteLabel}>A line you kept</figcaption>
                <blockquote>{quote.text}</blockquote>
                <p className={styles.quoteSource}>
                  {quote.book.title}
                  {quote.page ? `, p. ${quote.page}` : ''}
                </p>
              </figure>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Fact({ term, book, detail }: { term: string; book: Book; detail: string }) {
  return (
    <div className={styles.fact}>
      <dt>{term}</dt>
      <dd>
        <cite>{book.title}</cite>, {detail}
      </dd>
    </div>
  );
}

/** The most recent quote saved from a book finished that year. */
function useYearQuote(books: Book[] | undefined): (Quote & { book: Book }) | undefined {
  const [quote, setQuote] = useState<(Quote & { book: Book }) | undefined>();
  const ids = books?.map((b) => b.id).join() ?? '';
  useEffect(() => {
    let live = true;
    if (!books?.length) {
      setQuote(undefined);
      return;
    }
    void Promise.all(books.map(async (book) => (await library.listQuotes(book.id)).map((q) => ({ ...q, book })))).then(
      (lists) => {
        if (!live) return;
        const all = lists.flat().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setQuote(all[0]);
      },
    );
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids]);
  return quote;
}
