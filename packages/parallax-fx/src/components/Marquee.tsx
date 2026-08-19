import { useEffect, useRef, useState, type HTMLAttributes, type ReactNode } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

export type MarqueeDirection = 'left' | 'right' | 'up' | 'down';

export interface MarqueeProps extends HTMLAttributes<HTMLDivElement> {
  /** Travel speed in pixels per second. */
  speed?: number;
  direction?: MarqueeDirection;
  /** Space between items, in pixels. */
  gap?: number;
  pauseOnHover?: boolean;
  /** Fade both ends over this many pixels so items do not pop in at the edge. */
  fade?: number;
  disabled?: boolean;
  children?: ReactNode;
}

/**
 * An endless ticker of whatever you put inside.
 *
 * There is no frame loop here. The track gets one Web Animations API animation
 * that repeats forever, which the browser runs on the compositor, so a marquee
 * costs the same whether the tab is busy or idle. The number of copies is
 * measured from the container, so a wide screen gets more of them and a narrow
 * one does not carry markup it will never show.
 *
 * ```tsx
 * <Marquee speed={40} gap={48} pauseOnHover fade={80}>
 *   {logos.map((logo) => <img key={logo} src={logo} alt="" />)}
 * </Marquee>
 * ```
 */
export function Marquee({
  speed = 60,
  direction = 'left',
  gap = 32,
  pauseOnHover = false,
  fade = 0,
  disabled = false,
  children,
  style,
  ...rest
}: MarqueeProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<Animation | null>(null);
  const [copies, setCopies] = useState(2);

  const reduced = useReducedMotion();
  const off = reduced || disabled;

  const vertical = direction === 'up' || direction === 'down';
  const backwards = direction === 'right' || direction === 'down';

  useEffect(() => {
    const root = rootRef.current;
    const track = trackRef.current;
    if (!root || !track || off) return;

    const first = track.firstElementChild as HTMLElement | null;
    if (!first) return;

    const build = () => {
      animationRef.current?.cancel();
      animationRef.current = null;

      const copySize = vertical ? first.offsetHeight : first.offsetWidth;
      const rootSize = vertical ? root.offsetHeight : root.offsetWidth;
      if (copySize === 0) return;

      // Enough copies to cover the container plus one waiting off the edge.
      const needed = Math.max(2, Math.ceil(rootSize / (copySize + gap)) + 1);
      if (needed !== copies) {
        setCopies(needed);
        return;
      }

      // Shifting by exactly one copy plus one gap puts the track back where it
      // started, which is what makes the seam invisible.
      const distance = copySize + gap;
      const axis = vertical ? 'Y' : 'X';
      const from = backwards ? -distance : 0;
      const to = backwards ? 0 : -distance;

      animationRef.current = track.animate(
        [{ transform: `translate${axis}(${from}px)` }, { transform: `translate${axis}(${to}px)` }],
        { duration: (distance / speed) * 1000, iterations: Infinity, easing: 'linear' },
      );
    };

    build();

    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(build) : undefined;
    observer?.observe(root);
    observer?.observe(first);

    return () => {
      observer?.disconnect();
      animationRef.current?.cancel();
      animationRef.current = null;
    };
  }, [off, vertical, backwards, gap, speed, copies]);

  const edge = vertical ? 'bottom' : 'right';
  const mask =
    fade > 0
      ? `linear-gradient(to ${edge}, transparent, black ${fade}px, black calc(100% - ${fade}px), transparent)`
      : undefined;

  const count = off ? 1 : copies;

  return (
    <div
      {...rest}
      ref={rootRef}
      onMouseEnter={pauseOnHover ? () => animationRef.current?.pause() : undefined}
      onMouseLeave={pauseOnHover ? () => animationRef.current?.play() : undefined}
      style={{
        overflow: 'hidden',
        maskImage: mask,
        WebkitMaskImage: mask,
        ...style,
      }}
    >
      <div
        ref={trackRef}
        style={{
          display: 'flex',
          flexDirection: vertical ? 'column' : 'row',
          gap,
          width: vertical ? undefined : 'max-content',
          height: vertical ? 'max-content' : undefined,
          willChange: 'transform',
        }}
      >
        {Array.from({ length: count }, (_, index) => (
          <div
            key={index}
            // Only the first copy is real content, the rest would be read out twice.
            aria-hidden={index > 0 || undefined}
            style={{
              display: 'flex',
              flexDirection: vertical ? 'column' : 'row',
              gap,
              flexShrink: 0,
            }}
          >
            {children}
          </div>
        ))}
      </div>
    </div>
  );
}
