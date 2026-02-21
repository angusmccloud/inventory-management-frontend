'use client';

import React, { useRef, useState, useCallback } from 'react';
import type { PullToRefreshProps } from './PullToRefresh.types';
import type { PullToRefreshPhase } from '@/types/pwa';
import { useSnackbar } from '@/contexts/SnackbarContext';

const DEFAULT_THRESHOLD = 80;

export function PullToRefresh({
  onRefresh,
  threshold = DEFAULT_THRESHOLD,
  enabled = true,
  children,
}: PullToRefreshProps): React.ReactElement {
  const { showSnackbar } = useSnackbar();
  const [phase, setPhase] = useState<PullToRefreshPhase>('idle');
  const [pullDistance, setPullDistance] = useState(0);

  const startYRef = useRef<number | null>(null);
  // deltaRef keeps the pull delta in sync between pointerMove and pointerUp
  // without relying on stale closure state.
  const deltaRef = useRef<number>(0);
  // Tracks refresh-in-progress to block concurrent gestures.
  const isRefreshingRef = useRef<boolean>(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // ── Gesture handlers ──────────────────────────────────────────────────────

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!enabled || isRefreshingRef.current) return;
      const wrapper = wrapperRef.current;
      if (!wrapper) return;
      // Only start tracking when the content is scrolled to the very top.
      const scrollEl = wrapper.querySelector('[data-scroll-container]') ?? wrapper;
      if ((scrollEl as HTMLElement).scrollTop !== 0) return;
      startYRef.current = e.clientY;
      deltaRef.current = 0;
    },
    [enabled]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!enabled || isRefreshingRef.current || startYRef.current === null) return;
      const delta = e.clientY - startYRef.current;
      if (delta <= 0) {
        startYRef.current = null;
        deltaRef.current = 0;
        setPullDistance(0);
        setPhase('idle');
        return;
      }
      deltaRef.current = delta;
      setPullDistance(delta);
      setPhase(delta >= threshold ? 'releasing' : 'pulling');
    },
    [enabled, threshold]
  );

  const handlePointerUp = useCallback(async () => {
    if (startYRef.current === null) return;
    startYRef.current = null;

    const delta = deltaRef.current;
    deltaRef.current = 0;

    if (delta >= threshold && !isRefreshingRef.current) {
      isRefreshingRef.current = true;
      setPhase('refreshing');
      setPullDistance(0);
      try {
        await onRefresh();
      } catch {
        showSnackbar({ variant: 'error', text: 'Refresh failed. Please try again.' });
      } finally {
        isRefreshingRef.current = false;
        setPhase('idle');
      }
    } else {
      // Released below threshold — snap back
      setPullDistance(0);
      setPhase('idle');
    }
  }, [threshold, onRefresh, showSnackbar]);

  // ── Indicator visibility ─────────────────────────────────────────────────

  const showIndicator = phase === 'pulling' || phase === 'releasing' || phase === 'refreshing';
  const indicatorOffset = phase === 'refreshing' ? 48 : Math.min(pullDistance * 0.5, 48);
  const indicatorOpacity = phase === 'refreshing' ? 1 : Math.min(pullDistance / threshold, 1);

  // ── Accessibility label ───────────────────────────────────────────────────

  const statusLabel =
    phase === 'refreshing'
      ? 'Refreshing content'
      : phase === 'releasing'
        ? 'Release to refresh'
        : phase === 'pulling'
          ? 'Pull to refresh'
          : '';

  return (
    <div
      ref={wrapperRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={{ touchAction: 'pan-y', position: 'relative', overflowAnchor: 'none' }}
    >
      {/* Accessibility live region */}
      <div
        aria-live="polite"
        aria-label="Refreshing content"
        className="sr-only"
        role="status"
      >
        {statusLabel}
      </div>

      {/* Pull indicator */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'center',
          transform: `translateY(${indicatorOffset - 40}px)`,
          transition: phase === 'refreshing' ? 'transform 0.2s ease' : undefined,
          pointerEvents: 'none',
          zIndex: 10,
        }}
      >
        {showIndicator && (
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              border: '3px solid rgb(var(--color-primary))',
              borderTopColor: 'transparent',
              animation: phase === 'refreshing' ? 'ptr-spin 0.7s linear infinite' : undefined,
              opacity: indicatorOpacity,
            }}
          />
        )}
      </div>

      {/* Spin keyframe */}
      <style>{`
        @keyframes ptr-spin {
          to { transform: rotate(360deg); }
        }
      `}</style>

      {children}
    </div>
  );
}
