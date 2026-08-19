import type { HTMLAttributes, ReactNode } from 'react';
import { useScrollParallax, type ScrollParallaxOptions } from '../hooks/useScrollParallax';

export interface ScrollParallaxProps
  extends ScrollParallaxOptions,
    Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  children?: ReactNode;
}

/**
 * Wrap anything and give it a scroll speed.
 *
 * Negative speeds hold an element back, positive speeds push it ahead. Stack a
 * few in the same section and the depth appears on its own.
 *
 * ```tsx
 * <ScrollParallax speed={-0.14}><img src="sky.jpg" alt="" /></ScrollParallax>
 * <ScrollParallax speed={0.18}><CardGrid /></ScrollParallax>
 * ```
 */
export function ScrollParallax({
  speed,
  damping,
  axis,
  rotate,
  scale,
  maxOffset,
  disabled,
  applyTransform,
  children,
  ...rest
}: ScrollParallaxProps) {
  const ref = useScrollParallax<HTMLDivElement>({
    speed,
    damping,
    axis,
    rotate,
    scale,
    maxOffset,
    disabled,
    applyTransform,
  });

  return (
    <div ref={ref} {...rest}>
      {children}
    </div>
  );
}
