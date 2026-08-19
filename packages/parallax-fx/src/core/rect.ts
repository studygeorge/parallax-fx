import { wake } from './engine';

/**
 * Cached `getBoundingClientRect` for an element.
 *
 * Calling `getBoundingClientRect` inside a frame task forces a synchronous
 * layout, and doing that for every effect on the page is where scroll jank
 * usually comes from. Here the rect is measured once and only re-measured
 * after something that could have moved it.
 */
export interface RectTracker {
  read(): DOMRect | null;
  invalidate(): void;
  destroy(): void;
}

export function createRectTracker(getElement: () => HTMLElement | null): RectTracker {
  let cached: DOMRect | null = null;
  let dirty = true;

  const invalidate = () => {
    dirty = true;
    // A scroll or a resize can move the target, so the loop has to be running
    // to notice it.
    wake();
  };

  let resizeObserver: ResizeObserver | undefined;
  if (typeof window !== 'undefined') {
    window.addEventListener('resize', invalidate);
    window.addEventListener('scroll', invalidate, { passive: true, capture: true });
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(invalidate);
      const element = getElement();
      if (element) resizeObserver.observe(element);
    }
  }

  return {
    read() {
      if (dirty) {
        const element = getElement();
        cached = element ? element.getBoundingClientRect() : null;
        dirty = false;
      }
      return cached;
    },
    invalidate,
    destroy() {
      if (typeof window === 'undefined') return;
      window.removeEventListener('resize', invalidate);
      window.removeEventListener('scroll', invalidate, { capture: true });
      resizeObserver?.disconnect();
    },
  };
}
