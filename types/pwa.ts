/**
 * PWA Type Definitions
 *
 * Client-side types for iOS PWA mode detection and pull-to-refresh gesture phases.
 * Feature: 017-ios-pwa-enhancements
 */

/**
 * Represents the current iOS PWA mode detection state.
 * `isPWA` is true only when the app is running as a home-screen PWA on iOS
 * (window.navigator.standalone === true). Always false on SSR.
 */
export interface PWAModeState {
  /** Whether the app is running as an installed iOS PWA (standalone mode). */
  isPWA: boolean;
  /** Whether the PWA detection effect has run (false during SSR/initial render). */
  isReady: boolean;
}

/**
 * The phase of the pull-to-refresh gesture.
 *
 * - `'idle'`       — No gesture in progress.
 * - `'pulling'`    — User is pulling down but has not yet reached the threshold.
 * - `'releasing'`  — User has exceeded the threshold and is about to trigger refresh.
 * - `'refreshing'` — The onRefresh callback is executing.
 */
export type PullToRefreshPhase = 'idle' | 'pulling' | 'releasing' | 'refreshing';
