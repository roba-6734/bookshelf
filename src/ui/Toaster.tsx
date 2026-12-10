import { AnimatePresence, motion } from 'motion/react';
import { toast, useToast } from './toast';
import styles from './Toaster.module.css';

/** One quiet slip at the bottom of the screen, like a library receipt. */
export function Toaster() {
  const t = useToast();
  return (
    <div className={styles.region} role="status" aria-live="polite">
      <AnimatePresence>
        {t && (
          <motion.div
            key={t.id}
            className={styles.toast}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.18 }}
            onPointerEnter={toast.hold}
            onPointerLeave={toast.release}
            onFocus={toast.hold}
            onBlur={toast.release}
          >
            <span>{t.message}</span>
            {t.action && (
              <button
                type="button"
                className={styles.action}
                onClick={() => {
                  t.action!.run();
                  toast.dismiss();
                }}
              >
                {t.action.label}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
