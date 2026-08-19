import { useEffect, useRef, useState, type HTMLAttributes } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useInViewFlag } from '../hooks/useInView';

export interface KenBurnsProps extends HTMLAttributes<HTMLDivElement> {
  images: string[];
  /** How long each photo is on screen, in milliseconds. */
  interval?: number;
  /** Crossfade length, in milliseconds. */
  fade?: number;
  /** How far the photo zooms in over its turn. */
  zoom?: number;
  /** How far it drifts sideways and vertically, as a share of the frame. */
  pan?: number;
  /** CSS aspect ratio for the frame. */
  ratio?: string;
  alt?: string;
  disabled?: boolean;
}

// Fixed rather than random so the server and the client agree on the first
// frame, and so a reload does not change the composition of a hero.
const DIRECTIONS: Array<[number, number]> = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];

/**
 * A slideshow where each photo slowly pushes in and drifts.
 *
 * The pan direction rotates through a fixed list so two neighbouring photos
 * never travel the same way, which is what makes the sequence read as motion
 * rather than as a stack of zooms.
 *
 * ```tsx
 * <KenBurns images={photos} ratio="16 / 9" interval={6000} />
 * ```
 */
export function KenBurns({
  images,
  interval = 5500,
  fade = 1400,
  zoom = 1.16,
  pan = 0.04,
  ratio = '16 / 9',
  alt = '',
  disabled = false,
  style,
  ...rest
}: KenBurnsProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<Array<HTMLImageElement | null>>([]);
  const [active, setActive] = useState(0);
  const reduced = useReducedMotion();
  const inView = useInViewFlag(rootRef, { rootMargin: '10% 0px' });

  const off = reduced || disabled || images.length === 0;

  useEffect(() => {
    if (off || images.length < 2) return;

    const timer = window.setInterval(() => {
      // Skip the tick when the slideshow is off screen, otherwise a visitor
      // scrolling back up finds it three photos further along.
      if (!inView.current) return;
      setActive((current) => (current + 1) % images.length);
    }, interval);

    return () => window.clearInterval(timer);
  }, [off, images.length, interval, inView]);

  useEffect(() => {
    if (off) return;
    const image = slideRefs.current[active];
    if (!image) return;

    const [dx, dy] = DIRECTIONS[active % DIRECTIONS.length];
    const shiftX = dx * pan * 100;
    const shiftY = dy * pan * 100;

    image.getAnimations().forEach((animation) => animation.cancel());
    image.animate(
      [
        { transform: 'translate3d(0, 0, 0) scale(1)' },
        { transform: `translate3d(${shiftX}%, ${shiftY}%, 0) scale(${zoom})` },
      ],
      { duration: interval + fade, easing: 'linear', fill: 'forwards' },
    );
  }, [active, off, interval, fade, zoom, pan]);

  return (
    <div
      ref={rootRef}
      style={{ position: 'relative', overflow: 'hidden', aspectRatio: ratio, ...style }}
      {...rest}
    >
      {images.map((src, index) => (
        <img
          key={src}
          ref={(node) => {
            slideRefs.current[index] = node;
          }}
          src={src}
          alt={index === active ? alt : ''}
          draggable={false}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: index === active ? 1 : 0,
            transition: off ? undefined : `opacity ${fade}ms ease-in-out`,
            willChange: 'transform, opacity',
            userSelect: 'none',
          }}
        />
      ))}
    </div>
  );
}
