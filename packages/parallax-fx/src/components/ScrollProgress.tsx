import { useEffect, useRef, type HTMLAttributes } from 'react';
import { onFrame, wake } from '../core/engine';
import { createRectTracker } from '../core/rect';
import { clamp, damp, trim } from '../core/math';
import type { ParallaxRef } from '../core/types';
import { useReducedMotion } from '../hooks/useReducedMotion';

export interface ScrollProgressProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * Track one element instead of the whole page. Progress runs from the moment
   * its top edge reaches the top of the viewport to the moment its bottom edge
   * reaches the bottom, which is what reading progress actually means.
   */
  target?: ParallaxRef<HTMLElement>;
  /** Thickness of the bar in pixels. */
  height?: number;
  /** Anything CSS accepts as a background, so a gradient works too. */
  color?: string;
  /** Pin it to an edge of the screen, or place it yourself with `static`. */
  position?: 'top' | 'bottom' | 'static';
  /** Catch up factor per frame, 0 to 1. Set to 1 to follow the scrollbar exactly. */
  damping?: number;
  disabled?: boolean;
}

/**
 * A bar that fills as the page, or one element, scrolls past.
 *
 * It scales a single element on the x axis rather than animating its width, so
 * the browser never has to lay anything out again while you scroll. The value
 * also lands in `--pfx-progress` on the wrapper if you want to hang something
 * else off it.
 *
 * ```tsx
 * <ScrollProgress color="linear-gradient(90deg, #6ee7ff, #a78bfa)" />
 * ```
 */
export function ScrollProgress({
  target,
  height = 3,
  color = 'currentColor',
  position = 'top',
  damping = 0.2,
  disabled = false,
  style,
  ...rest
}: ScrollProgressProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const settings = useRef({ target, damping });
  settings.current = { target, damping };

  // Easing a progress bar is decoration. Following the scrollbar exactly is not.
  const factor = reduced ? 1 : damping;

  useEffect(() => {
    const root = rootRef.current;
    const bar = barRef.current;
    if (!root || !bar || disabled) return;

    const tracked = settings.current.target;
    const rect = tracked ? createRectTracker(() => tracked.current) : null;

    // With no element to watch there is no rect tracker waking the loop for us.
    const onScroll = () => wake();
    if (!rect) {
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll);
    }

    let current = 0;

    const stop = onFrame((dt) => {
      let value = 0;

      if (rect) {
        const box = rect.read();
        if (!box) return;
        const total = box.height - window.innerHeight;
        value = total <= 0 ? 0 : clamp(-box.top / total, 0, 1);
      } else {
        const total = document.documentElement.scrollHeight - window.innerHeight;
        value = total <= 0 ? 0 : clamp(window.scrollY / total, 0, 1);
      }

      current = damp(current, value, factor, dt);

      root.style.setProperty('--pfx-progress', String(trim(current)));
      bar.style.transform = `scaleX(${trim(current)})`;

      return Math.abs(value - current) > 0.0005;
    });

    return () => {
      stop();
      rect?.destroy();
      if (!rect) {
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
      }
    };
  }, [disabled, factor]);

  return (
    <div
      ref={rootRef}
      style={{
        position: position === 'static' ? 'relative' : 'fixed',
        top: position === 'top' ? 0 : undefined,
        bottom: position === 'bottom' ? 0 : undefined,
        left: 0,
        right: 0,
        height,
        pointerEvents: 'none',
        zIndex: 60,
        ...style,
      }}
      {...rest}
    >
      <div
        ref={barRef}
        style={{
          height: '100%',
          background: color,
          transform: 'scaleX(0)',
          transformOrigin: 'left center',
          willChange: 'transform',
        }}
      />
    </div>
  );
}
