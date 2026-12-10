import { useSyncExternalStore } from 'react';
import { ambience, type Ambience } from '../../lib/ambience';
import styles from './LibraryFooter.module.css';

const SOUNDS: { kind: Ambience; label: string }[] = [
  { kind: 'rain', label: 'Rain' },
  { kind: 'fire', label: 'Fireplace' },
];

/** Rain or a fireplace in the background, made on the device. Plays only when pressed. */
export function SoundToggle() {
  const current = useSyncExternalStore(ambience.subscribe, ambience.current, () => null);
  return (
    <div className={styles.sound} role="group" aria-labelledby="sound-label">
      <span id="sound-label" className={styles.note}>
        Sound for reading
      </span>
      {SOUNDS.map((s) => (
        <button
          key={s.kind}
          type="button"
          className={styles.button}
          aria-pressed={current === s.kind}
          onClick={() => ambience.toggle(s.kind)}
        >
          {s.label}
        </button>
      ))}
    </div>
  );
}
