import React from 'react';

// Lazy import with one self-healing reload.
//
// After a deploy, chunk files are renamed. A tab (or a crawler) still
// holding the previous build asks for chunks that no longer exist and
// the import fails with "Failed to fetch dynamically imported module"
// (seen in error_events 2026-12-16 and 2026-12-20). One full reload
// fetches the current build and heals it; a session flag keeps the
// reload from looping if the failure is real, in which case the error
// propagates to the error boundary as before.
export function lazyWithRetry<T extends React.ComponentType<never>>(
  factory: () => Promise<{ default: T }>,
): React.LazyExoticComponent<T> {
  return React.lazy(async () => {
    try {
      return await factory();
    } catch (err) {
      const KEY = 'chunk-reload-once';
      try {
        if (!sessionStorage.getItem(KEY)) {
          sessionStorage.setItem(KEY, '1');
          window.location.reload();
          // The reload is on its way; never settle this import.
          return new Promise<{ default: T }>(() => {});
        }
      } catch {
        // Storage unavailable (private mode, bots): fall through and
        // surface the original error instead of reloading blindly.
      }
      throw err;
    }
  });
}
