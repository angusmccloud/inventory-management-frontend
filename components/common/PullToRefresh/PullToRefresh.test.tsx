/**
 * PullToRefresh Component Tests
 * Feature: 017-ios-pwa-enhancements
 */

import React from 'react';
import { render, screen, act, fireEvent, waitFor } from '@testing-library/react';
import { PullToRefresh } from './PullToRefresh';
import { SnackbarProvider } from '@/contexts/SnackbarContext';

// Wrap component in SnackbarProvider for error testing
const Wrapper = ({ children }: { children: React.ReactNode }) => (
  <SnackbarProvider>{children}</SnackbarProvider>
);

function renderPullToRefresh(props: {
  onRefresh: () => Promise<void>;
  threshold?: number;
  enabled?: boolean;
}) {
  return render(
    <Wrapper>
      <PullToRefresh {...props}>
        <div>Page Content</div>
      </PullToRefresh>
    </Wrapper>
  );
}

/** Fire a pointer-down, pointer-move, pointer-up sequence with act wrapping. */
async function firePointerSequence(
  element: HTMLElement,
  startY: number,
  moveY: number
): Promise<void> {
  act(() => {
    fireEvent.pointerDown(element, { clientY: startY });
  });
  act(() => {
    fireEvent.pointerMove(element, { clientY: moveY });
  });
  await act(async () => {
    fireEvent.pointerUp(element);
  });
}

describe('PullToRefresh', () => {
  it('renders children', () => {
    renderPullToRefresh({ onRefresh: jest.fn().mockResolvedValue(undefined) });
    expect(screen.getByText('Page Content')).toBeInTheDocument();
  });

  it('does NOT fire onRefresh when pull distance is below threshold', async () => {
    const onRefresh = jest.fn().mockResolvedValue(undefined);
    const { container } = renderPullToRefresh({ onRefresh, threshold: 80 });
    const wrapper = container.firstElementChild as HTMLElement;
    // Pull 40px — below 80px threshold
    await firePointerSequence(wrapper, 100, 140);
    expect(onRefresh).not.toHaveBeenCalled();
  });

  it('fires onRefresh when pull distance meets or exceeds threshold', async () => {
    const onRefresh = jest.fn().mockResolvedValue(undefined);
    const { container } = renderPullToRefresh({ onRefresh, threshold: 80 });
    const wrapper = container.firstElementChild as HTMLElement;
    // Pull 100px — above 80px threshold
    await firePointerSequence(wrapper, 100, 200);
    await waitFor(() => {
      expect(onRefresh).toHaveBeenCalledTimes(1);
    });
  });

  it('blocks concurrent refresh — second gesture ignored while refreshing', async () => {
    let resolveFirst!: () => void;
    const firstRefresh = new Promise<void>((res) => {
      resolveFirst = res;
    });
    const onRefresh = jest.fn().mockReturnValueOnce(firstRefresh).mockResolvedValue(undefined);

    const { container } = renderPullToRefresh({ onRefresh, threshold: 80 });
    const wrapper = container.firstElementChild as HTMLElement;

    // First gesture — triggers refresh (which is still pending)
    await firePointerSequence(wrapper, 100, 200);

    // Second gesture before first completes — should be blocked
    await firePointerSequence(wrapper, 100, 200);

    // Resolve the first refresh
    await act(async () => {
      resolveFirst();
    });

    // Only one call despite two gestures
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it('shows error snackbar when onRefresh promise rejects', async () => {
    const onRefresh = jest.fn().mockRejectedValue(new Error('Network error'));
    const { container } = renderPullToRefresh({ onRefresh, threshold: 80 });
    const wrapper = container.firstElementChild as HTMLElement;
    await firePointerSequence(wrapper, 100, 200);
    await waitFor(() => {
      expect(screen.getByText(/Refresh failed/i)).toBeInTheDocument();
    });
  });
});
