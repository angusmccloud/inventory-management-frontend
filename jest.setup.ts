import '@testing-library/jest-dom';

// Add custom matchers
expect.extend({});

// ─────────────────────────────────────────────────────────────────────────────
// PointerEvent polyfill — jsdom does not include PointerEvent.
// Inherit from MouseEvent so that clientX/Y and other properties work correctly
// in tests that simulate touch/pointer gestures (e.g. PullToRefresh).
// Feature: 017-ios-pwa-enhancements
// ─────────────────────────────────────────────────────────────────────────────
if (typeof (global as typeof globalThis & { PointerEvent?: unknown }).PointerEvent === 'undefined') {
  class PointerEventPolyfill extends MouseEvent {
    public readonly pointerId: number;
    public readonly width: number;
    public readonly height: number;
    public readonly pressure: number;
    public readonly pointerType: string;
    public readonly isPrimary: boolean;

    constructor(type: string, init: PointerEventInit = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 0;
      this.width = init.width ?? 1;
      this.height = init.height ?? 1;
      this.pressure = init.pressure ?? 0;
      this.pointerType = init.pointerType ?? 'mouse';
      this.isPrimary = init.isPrimary ?? true;
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (global as any).PointerEvent = PointerEventPolyfill;
}

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter() {
    return {
      push: jest.fn(),
      replace: jest.fn(),
      prefetch: jest.fn(),
      back: jest.fn(),
      pathname: '/',
      query: {},
      asPath: '/',
    };
  },
  useSearchParams() {
    return new URLSearchParams();
  },
  usePathname() {
    return '/';
  },
}));

// Mock environment variables
process.env['NEXT_PUBLIC_API_URL'] = 'http://localhost:3000/api';
