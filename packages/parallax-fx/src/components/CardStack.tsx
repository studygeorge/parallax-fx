import { Children, useEffect, useRef, type HTMLAttributes, type ReactNode } from 'react';
import { onFrame } from '../core/engine';
import { createRectTracker } from '../core/rect';
import { coverDepths } from '../core/stack';
import { trim } from '../core/math';
import { useInViewFlag } from '../hooks/useInView';

export interface CardStackProps extends HTMLAttributes<HTMLDivElement> {
  /** Distance in pixels from the top of the viewport where the first card pins. */
  top?: number;
  /** Each card pins this much lower than the one before, so the stack shows its edges. */
  step?: number;
  /** Scale taken off a card for every card covering it. */
  shrink?: number;
  /** Brightness taken off a card for every card covering it, 0 to 1. Set to 0 to skip the filter. */
  dim?: number;
  /** Stop counting past this depth, so the bottom of a long stack does not disappear. */
  maxDepth?: number;
  /** Space below each card. This is the distance you scroll between them. */
  gap?: number;
  disabled?: boolean;
  children?: ReactNode;
}

/**
 * Cards that pin one after another and settle into a stack as you scroll.
 *
 * The pinning is `position: sticky` with a growing offset, so the browser keeps
 * the cards in place on its own. The only thing this measures per frame is the
 * container, one rect for the whole stack, and each card's resting position is
 * cached until the layout actually changes height.
 *
 * ```tsx
 * <CardStack top={90} gap={120}>
 *   {posts.map((post) => <article key={post.id}>{post.title}</article>)}
 * </CardStack>
 * ```
 */
export function CardStack({
  top = 80,
  step = 16,
  shrink = 0.045,
  dim = 0.08,
  maxDepth = 3,
  gap = 96,
  disabled = false,
  children,
  style,
  ...rest
}: CardStackProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const inView = useInViewFlag(rootRef, { rootMargin: '20% 0px' });

  const settings = useRef({ top, step, shrink, dim, maxDepth });
  settings.current = { top, step, shrink, dim, maxDepth };

  useEffect(() => {
    const root = rootRef.current;
    if (!root || disabled) return;

    const rect = createRectTracker(() => rootRef.current);

    let offsets: number[] = [];
    let measuredHeight = -1;

    // `offsetTop` on a stuck card reports where it is stuck, not where it lives
    // in the flow, so the sticking is switched off for the one read that finds
    // the resting row and switched straight back. Nothing paints in between.
    const restingOffsets = (cards: HTMLElement[]) => {
      for (const card of cards) card.style.position = 'static';
      const result = cards.map((card) => card.offsetTop);
      for (const card of cards) card.style.position = 'sticky';
      return result;
    };

    const stop = onFrame(() => {
      if (!inView.current) return;

      const box = rect.read();
      if (!box) return;

      const cards = Array.from(root.children) as HTMLElement[];
      if (cards.length === 0) return;

      const config = settings.current;

      // Resting positions only move when the layout reflows, and a reflow that
      // matters always changes the container's height.
      if (box.height !== measuredHeight || offsets.length !== cards.length) {
        offsets = restingOffsets(cards);
        measuredHeight = box.height;
      }

      const pins = cards.map((_, index) => config.top + index * config.step);
      const tops = offsets.map((offset) => box.top + offset);
      const depths = coverDepths(tops, pins, window.innerHeight);

      cards.forEach((card, index) => {
        const depth = Math.min(depths[index], config.maxDepth);
        card.style.transform = `scale(${trim(1 - depth * config.shrink)})`;
        if (config.dim > 0) {
          card.style.filter = `brightness(${trim(1 - depth * config.dim)})`;
        }
      });
    });

    return () => {
      stop();
      rect.destroy();
      for (const card of Array.from(root.children) as HTMLElement[]) {
        card.style.transform = '';
        card.style.filter = '';
      }
    };
  }, [disabled, inView]);

  return (
    <div ref={rootRef} style={{ position: 'relative', ...style }} {...rest}>
      {Children.map(children, (child, index) => (
        <div
          style={{
            position: 'sticky',
            top: top + index * step,
            marginBottom: gap,
            transformOrigin: 'top center',
            willChange: 'transform',
          }}
        >
          {child}
        </div>
      ))}
    </div>
  );
}
