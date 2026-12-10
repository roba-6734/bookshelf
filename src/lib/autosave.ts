export type SaveState = 'idle' | 'pending' | 'saving' | 'saved' | 'error';

/**
 * Debounced saver: `queue(v)` saves `v` once input pauses for `delay` ms;
 * `flush()` saves anything pending right now (on close, on tab hide).
 * Only the latest value is ever written.
 */
export function createAutosaver<T>(
  save: (value: T) => Promise<void>,
  onState: (s: SaveState) => void,
  delay = 800,
) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: { value: T } | undefined;
  let inFlight: Promise<void> = Promise.resolve();

  const run = () => {
    timer = undefined;
    if (!pending) return inFlight;
    const { value } = pending;
    pending = undefined;
    onState('saving');
    inFlight = inFlight
      .then(() => save(value))
      .then(
        () => onState(pending ? 'pending' : 'saved'),
        () => onState('error'),
      );
    return inFlight;
  };

  return {
    queue(value: T) {
      pending = { value };
      onState('pending');
      if (timer) clearTimeout(timer);
      timer = setTimeout(run, delay);
    },
    flush(): Promise<void> {
      if (timer) clearTimeout(timer);
      return run();
    },
    cancel() {
      if (timer) clearTimeout(timer);
      pending = undefined;
    },
  };
}
