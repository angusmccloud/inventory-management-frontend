/**
 * PullToRefresh Component Types
 * Feature: 017-ios-pwa-enhancements
 */

import type { PullToRefreshPhase } from '@/types/pwa';

export type { PullToRefreshPhase };

export interface PullToRefreshProps {
  /** Async callback invoked when the user completes the pull-to-refresh gesture. */
  onRefresh: () => Promise<void>;
  /**
   * Distance in pixels the user must pull before the refresh is triggered.
   * @default 80
   */
  threshold?: number;
  /**
   * When false the component ignores gesture events (e.g. during a concurrent refresh).
   * @default true
   */
  enabled?: boolean;
  /** Page content wrapped by the pull-to-refresh container. */
  children: React.ReactNode;
}
