import { useEffect, useRef, type HTMLAttributes, type ReactNode } from 'react';
import { onFrame } from '../core/engine';
import { createRectTracker } from '../core/rect';
import { clamp, trim } from '../core/math';
import { useInViewFlag } from '../hooks/useInView';

export interface StickyScrubProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * How much scrolling to spend on the section, in viewport heights.
   * 2 means the panel stays pinned while the visitor scrolls two screens.
   */
  length?: number;
  /** Distance in pixels from the top of the viewport where the panel pins. */
  top?: number;
  /**
   * Called on every frame the section is on screen, with progress from 0 to 1.
   * This runs inside the frame task, so write to a ref or straight to the DOM.
   * Calling setState here will re-render your page sixty times a second.
   */
  onScrub?: (progress: number) => void;
  children?: ReactNode;
}

/**
 * Pin a panel and hand you its scroll progress from 0 to 1.
 *
 * This is the piece people usually reach for GSAP ScrollTrigger to get. The
 * pinning itself is plain `position: sticky`, so the browser does it on the
 * compositor and nothing can drift out of sync. The only thing measured per
 * frame is the outer container, one rect for the whole section.
 *
 * Progress lands in the `--pfx-progress` custom property on the panel, so most
 * of the time you can drive the whole thing from CSS and never write a callback.
 *
 * ```tsx
 * <StickyScrub length={2}>
 *   <h2 style={{ opacity: 'var(--pfx-progress)' }}>Comes in as you scroll</h2>
 * </StickyScrub>
 * ```
 */
export function StickyScrub({
  length = 2,
  top = 0,
  onScrub,
  children,
  style,
  ...rest
}: StickyScrubProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inView = useInViewFlag(rootRef, { rootMargin: '10% 0px' });

  const settings = useRef({ top, onScrub });
  settings.current = { top, onScrub };

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;

    const rect = createRectTracker(() => rootRef.current);

    const stop = onFrame(() => {
      if (!inView.current) return;

      const box = rect.read();
      if (!box) return;

      // The panel is stuck from the moment the container's top passes the pin
      // line until its bottom edge catches up with the panel's bottom edge.
      const range = box.height - panel.offsetHeight;
      const config = settings.current;
      const value = range <= 0 ? 0 : clamp((config.top - box.top) / range, 0, 1);

      panel.style.setProperty('--pfx-progress', String(trim(value)));
      config.onScrub?.(value);
    });

    return () => {
      stop();
      rect.destroy();
    };
  }, [inView]);

  return (
    <div
      ref={rootRef}
      style={{ position: 'relative', height: `${(length + 1) * 100}vh`, ...style }}
      {...rest}
    >
      <div
        ref={panelRef}
        style={{ position: 'sticky', top, height: `calc(100vh - ${top}px)` }}
      >
        {children}
      </div>
    </div>
  );
}
