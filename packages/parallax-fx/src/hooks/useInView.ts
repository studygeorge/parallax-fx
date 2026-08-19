import { useEffect, useRef } from 'react';
import type { ParallaxRef, ValueRef } from '../core/types';
import { wake } from '../core/engine';

export interface UseInViewFlagOptions {
  /** Grow the observed area so an element starts animating slightly before it appears. */
  rootMargin?: string;
  /** Skip the observer entirely and always report true. */
  disabled?: boolean;
}

/**
 * Visibility as a mutable ref rather than React state.
 *
 * Frame tasks read `flag.current` and bail out early when the element is off
 * screen, and nothing re-renders while you scroll past a page full of effects.
 */
export function useInViewFlag(
  target: ParallaxRef<Element>,
  { rootMargin = '15% 0px', disabled = false }: UseInViewFlagOptions = {},
): ValueRef<boolean> {
  const inView = useRef(true);

  useEffect(() => {
    const element = target.current;
    if (disabled || !element || typeof IntersectionObserver === 'undefined') {
      inView.current = true;
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) inView.current = entry.isIntersecting;
        // An element that just came into view has a frame of catching up to do.
        wake();
      },
      { rootMargin },
    );
    observer.observe(element);

    return () => observer.disconnect();
  }, [target, rootMargin, disabled]);

  return inView;
}
