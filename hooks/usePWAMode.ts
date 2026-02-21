/**
 * usePWAMode Hook
 *
 * Detects whether the app is running as an installed iOS PWA (standalone mode).
 * SSR-safe: returns `{ isPWA: false, isReady: false }` on the server.
 * Feature: 017-ios-pwa-enhancements
 */

'use client';

import { useState, useEffect } from 'react';
import type { PWAModeState } from '@/types/pwa';

/**
 * Detects iOS standalone (PWA) mode.
 *
 * @returns `{ isPWA, isReady }` — isPWA is true only when running as a home-screen
 * PWA on iOS (window.navigator.standalone === true). isReady becomes true after the
 * client-side effect executes.
 */
export function usePWAMode(): PWAModeState {
  const [state, setState] = useState<PWAModeState>({ isPWA: false, isReady: false });

  useEffect(() => {
    // Cast to access the non-standard iOS standalone property
    const nav = window.navigator as Navigator & { standalone?: boolean };
    const isStandalone = nav.standalone === true;

    // Dev-only escape hatch: append ?pwa=true to activate PWA mode in the browser.
    // The flag is stored in sessionStorage so it survives Next.js client-side navigation
    // (which does not preserve query params across route changes).
    let isDevOverride = false;
    if (process.env.NODE_ENV === 'development') {
      const inUrl = new URLSearchParams(window.location.search).get('pwa') === 'true';
      if (inUrl) {
        sessionStorage.setItem('pwa-dev-override', 'true');
      }
      isDevOverride = sessionStorage.getItem('pwa-dev-override') === 'true';
    }

    setState({ isPWA: isStandalone || isDevOverride, isReady: true });
  }, []);

  return state;
}
