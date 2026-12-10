import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { toast } from './toast';

/**
 * Registers the service worker (production builds only) and speaks up twice:
 * once when the app is first ready to work offline, and when a new version
 * is waiting. It never reloads by itself, so an open note is never cut off.
 */
export function AppUpdates() {
  const {
    offlineReady: [offlineReady],
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      // An installed app can stay open for days: look for a new version hourly.
      if (registration) setInterval(() => void registration.update(), 60 * 60 * 1000);
    },
  });

  useEffect(() => {
    if (offlineReady) toast.show('My Library now works offline.');
  }, [offlineReady]);

  useEffect(() => {
    if (needRefresh)
      toast.show('A new version is ready.', { label: 'Reload', run: () => void updateServiceWorker(true) }, Infinity);
  }, [needRefresh, updateServiceWorker]);

  return null;
}
