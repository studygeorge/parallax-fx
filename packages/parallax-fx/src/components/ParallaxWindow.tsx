import { useEffect, useRef, type HTMLAttributes } from 'react';
import { onFrame } from '../core/engine';
import { acquirePointer, getPointer } from '../core/pointer';
import { createRectTracker } from '../core/rect';
import { clamp, damp, trim } from '../core/math';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useInViewFlag } from '../hooks/useInView';

export interface ParallaxWindowProps extends HTMLAttributes<HTMLDivElement> {
  src: string;
  alt?: string;
  /** How much bigger the photo is than its frame. The overflow is the travel budget. */
  zoom?: number;
  /** Pointer travel in pixels. */
  strength?: number;
  /** Scroll travel in pixels across the element's trip through the viewport. */
  scrollStrength?: number;
  /** Which inputs move the photo. */
  mode?: 'pointer' | 'scroll' | 'both';
  /** Catch up factor per frame, 0 to 1. */
  damping?: number;
  /** CSS aspect ratio for the frame, for example `16 / 9`. */
  ratio?: string;
  disabled?: boolean;
  loading?: 'eager' | 'lazy';
}

/**
 * A photo that drifts inside a fixed frame.
 *
 * The photo is scaled up by `zoom` and the leftover overflow is the entire
 * travel budget, so the movement is clamped to it and you never get a bare
 * edge peeking into the frame however hard the visitor scrubs.
 *
 * ```tsx
 * <ParallaxWindow src="/fjord.jpg" ratio="16 / 9" mode="both" zoom={1.22} />
 * ```
 */
export function ParallaxWindow({
  src,
  alt = '',
  zoom = 1.18,
  strength = 26,
  scrollStrength = 60,
  mode = 'both',
  damping = 0.09,
  ratio = '16 / 10',
  disabled = false,
  loading = 'lazy',
  style,
  ...rest
}: ParallaxWindowProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const reduced = useReducedMotion();
  const inView = useInViewFlag(rootRef, { rootMargin: '20% 0px' });

  const settings = useRef({ zoom, strength, scrollStrength, mode, damping });
  settings.current = { zoom, strength, scrollStrength, mode, damping };

  const off = reduced || disabled;

  useEffect(() => {
    const image = imageRef.current;
    if (!image || off) return;

    const usesPointer = mode !== 'scroll';
    const release = usesPointer ? acquirePointer() : undefined;
    const rect = createRectTracker(() => rootRef.current);

    let x = 0;
    let y = 0;

    const stop = onFrame((dt) => {
      if (!inView.current) return;

      const config = settings.current;
      const box = rect.read();
      if (!box || box.width === 0) return;

      // The photo is `zoom` times the frame, so half of the overflow is how far
      // it can move in each direction before an edge shows up.
      const budgetX = (box.width * (config.zoom - 1)) / 2;
      const budgetY = (box.height * (config.zoom - 1)) / 2;

      let targetX = 0;
      let targetY = 0;

      if (config.mode !== 'scroll') {
        const pointer = getPointer();
        const nx = clamp((pointer.clientX - (box.left + box.width / 2)) / (box.width / 2), -1, 1);
        const ny = clamp((pointer.clientY - (box.top + box.height / 2)) / (box.height / 2), -1, 1);
        targetX -= nx * config.strength;
        targetY -= ny * config.strength;
      }

      if (config.mode !== 'pointer') {
        const progress = clamp(
          (box.top + box.height / 2 - window.innerHeight / 2) / (window.innerHeight / 2),
          -1,
          1,
        );
        targetY += progress * config.scrollStrength;
      }

      const finalX = clamp(targetX, -budgetX, budgetX);
      const finalY = clamp(targetY, -budgetY, budgetY);

      x = damp(x, finalX, config.damping, dt);
      y = damp(y, finalY, config.damping, dt);

      image.style.transform =
        `translate3d(${trim(x)}px, ${trim(y)}px, 0) scale(${config.zoom})`;

      return Math.abs(finalX - x) > 0.05 || Math.abs(finalY - y) > 0.05;
    });

    image.style.willChange = 'transform';

    return () => {
      stop();
      rect.destroy();
      release?.();
      image.style.willChange = '';
    };
  }, [off, mode, inView]);

  return (
    <div
      ref={rootRef}
      style={{ position: 'relative', overflow: 'hidden', aspectRatio: ratio, ...style }}
      {...rest}
    >
      <img
        ref={imageRef}
        src={src}
        alt={alt}
        loading={loading}
        draggable={false}
        style={{
          display: 'block',
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${zoom})`,
          userSelect: 'none',
        }}
      />
    </div>
  );
}
