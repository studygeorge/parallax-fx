import { useEffect, useRef } from 'react';
import { onFrame } from '../core/engine';
import type { ParallaxRef, ValueRef } from '../core/types';
import { createRectTracker } from '../core/rect';
import { clamp, damp, trim } from '../core/math';
import { useReducedMotion } from './useReducedMotion';
import { useInViewFlag } from './useInView';

export interface ScrollParallaxOptions {
  /**
   * How far the element lags behind or runs ahead of the page.
   * Negative values hold it back, which is what you want for a background.
   * Useful range is about -0.4 to 0.4.
   */
  speed?: number;
  /** Catch up factor per frame, 0 to 1. Set to 1 for an instant, unsmoothed follow. */
  damping?: number;
  axis?: 'y' | 'x';
  /** Degrees of rotation across the element's trip through the viewport. */
  rotate?: number;
  /** Extra scale at the far end of the trip, so 0.1 means it reaches 1.1. */
  scale?: number;
  /** Cap the travel in pixels, handy when a big speed would push content out of its section. */
  maxOffset?: number;
  disabled?: boolean;
  applyTransform?: boolean;
}

/**
 * Move an element as the page scrolls.
 *
 * The offset is measured from the element's distance to the middle of the
 * viewport, so a layer sits exactly where you placed it when it is centred and
 * drifts symmetrically on the way in and on the way out.
 *
 * ```tsx
 * const bg = useScrollParallax({ speed: -0.14 });
 * const cards = useScrollParallax({ speed: 0.18 });
 * ```
 */
export function useScrollParallax<T extends HTMLElement = HTMLDivElement>(
  options: ScrollParallaxOptions = {},
): ParallaxRef<T> {
  const ref = useRef<T>(null);
  const reduced = useReducedMotion();
  const inView = useInViewFlag(ref, { rootMargin: '25% 0px' });

  const settings = useRef(options);
  settings.current = options;

  const off = reduced || options.disabled === true;

  useEffect(() => {
    const element = ref.current;
    if (!element || off) return;

    const rect = createRectTracker(() => ref.current);
    let current = 0;

    const stop = onFrame((dt) => {
      if (!inView.current) return;

      const {
        speed = 0.15,
        damping = 0.085,
        axis = 'y',
        rotate = 0,
        scale = 0,
        maxOffset,
        applyTransform = true,
      } = settings.current;

      const box = rect.read();
      if (!box) return;

      const viewport = axis === 'y' ? window.innerHeight : window.innerWidth;
      const centre =
        axis === 'y' ? box.top + box.height / 2 : box.left + box.width / 2;

      let target = (centre - viewport / 2) * speed;
      if (maxOffset !== undefined) target = clamp(target, -maxOffset, maxOffset);

      current = damp(current, target, damping, dt);

      element.style.setProperty('--pfx-scroll', `${trim(current)}px`);

      const moving = Math.abs(target - current) > 0.05;
      if (!applyTransform) return moving;

      const shift = trim(current);
      let transform =
        axis === 'y' ? `translate3d(0, ${shift}px, 0)` : `translate3d(${shift}px, 0, 0)`;

      if (rotate !== 0 || scale !== 0) {
        const progress = clamp((centre - viewport / 2) / (viewport / 2), -1, 1);
        if (rotate !== 0) transform += ` rotate(${trim(progress * rotate)}deg)`;
        if (scale !== 0) transform += ` scale(${trim(1 + Math.abs(progress) * scale)})`;
      }

      element.style.transform = transform;

      return moving;
    });

    element.style.willChange = 'transform';

    return () => {
      stop();
      rect.destroy();
      element.style.willChange = '';
      element.style.transform = '';
    };
  }, [off, inView]);

  return ref;
}

/**
 * Progress of an element through the viewport, from 0 when its top edge meets
 * the bottom of the screen to 1 when its bottom edge leaves the top.
 *
 * Written into a ref and into the `--pfx-progress` custom property, so you can
 * drive CSS straight from it without a single re-render.
 */
export function useScrollProgress<T extends HTMLElement = HTMLDivElement>(): {
  ref: ParallaxRef<T>;
  progress: ValueRef<number>;
} {
  const ref = useRef<T>(null);
  const progress = useRef(0);
  const inView = useInViewFlag(ref, { rootMargin: '25% 0px' });

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const rect = createRectTracker(() => ref.current);

    const stop = onFrame(() => {
      if (!inView.current) return;
      const box = rect.read();
      if (!box) return;

      const total = window.innerHeight + box.height;
      const travelled = window.innerHeight - box.top;
      const value = clamp(travelled / total, 0, 1);

      progress.current = value;
      element.style.setProperty('--pfx-progress', String(trim(value)));
    });

    return () => {
      stop();
      rect.destroy();
    };
  }, [inView]);

  return { ref, progress };
}
