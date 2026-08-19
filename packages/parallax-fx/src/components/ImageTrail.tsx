import { useEffect, useRef, type HTMLAttributes, type ReactNode } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

export interface ImageTrailProps extends HTMLAttributes<HTMLDivElement> {
  /** The pictures to cycle through. Give it four or more or the repeat becomes obvious. */
  images: string[];
  /** Width of each picture in pixels. Height follows the aspect ratio. */
  size?: number;
  /** Pointer travel in pixels between two pictures. Smaller means a denser trail. */
  spacing?: number;
  /** How long one picture stays on screen, in milliseconds. */
  duration?: number;
  /** How many pictures can be on screen at once. */
  maxVisible?: number;
  /** Random tilt applied to each picture, in degrees. Set to 0 for a tidy trail. */
  tilt?: number;
  /** Fade the pictures out where they overlap the pointer's path. */
  fadeScale?: number;
  disabled?: boolean;
  children?: ReactNode;
}

/**
 * A trail of pictures that follows the pointer across a section.
 *
 * Pictures are spawned by distance travelled rather than by time, so the trail
 * looks the same whether the visitor sweeps the mouse or creeps across.
 * Everything runs on the Web Animations API and a fixed pool of elements, so
 * there is no React state and no allocation churn while it plays.
 *
 * ```tsx
 * <ImageTrail images={photos} style={{ height: '70vh' }}>
 *   <h2>Move the pointer</h2>
 * </ImageTrail>
 * ```
 */
export function ImageTrail({
  images,
  size = 220,
  spacing = 90,
  duration = 900,
  maxVisible = 10,
  tilt = 8,
  fadeScale = 0.82,
  disabled = false,
  children,
  style,
  ...rest
}: ImageTrailProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const poolRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const off = reduced || disabled || images.length === 0;

  const settings = useRef({ spacing, duration, tilt, fadeScale });
  settings.current = { spacing, duration, tilt, fadeScale };

  useEffect(() => {
    const root = rootRef.current;
    const pool = poolRef.current;
    if (!root || !pool || off) return;

    const slots = Array.from(pool.children) as HTMLElement[];
    if (slots.length === 0) return;

    let index = 0;
    let lastX = 0;
    let lastY = 0;
    let travelled = 0;
    let primed = false;

    const spawn = (x: number, y: number) => {
      const config = settings.current;
      const slot = slots[index % slots.length];
      index += 1;

      const angle = config.tilt === 0 ? 0 : (Math.random() * 2 - 1) * config.tilt;
      slot.style.left = `${x}px`;
      slot.style.top = `${y}px`;
      slot.style.zIndex = String(index);

      slot.getAnimations().forEach((animation) => animation.cancel());
      slot.animate(
        [
          { opacity: 0, transform: `translate(-50%, -50%) rotate(${angle}deg) scale(0.55)` },
          {
            opacity: 1,
            transform: `translate(-50%, -50%) rotate(${angle}deg) scale(1)`,
            offset: 0.18,
          },
          {
            opacity: 0,
            transform:
              `translate(-50%, -46%) rotate(${angle}deg) scale(${config.fadeScale})`,
          },
        ],
        { duration: config.duration, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' },
      );
    };

    const onMove = (event: PointerEvent) => {
      const box = root.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;

      if (!primed) {
        lastX = x;
        lastY = y;
        primed = true;
        spawn(x, y);
        return;
      }

      travelled += Math.hypot(x - lastX, y - lastY);
      lastX = x;
      lastY = y;

      if (travelled >= settings.current.spacing) {
        travelled = 0;
        spawn(x, y);
      }
    };

    const onLeave = () => {
      primed = false;
      travelled = 0;
    };

    root.addEventListener('pointermove', onMove, { passive: true });
    root.addEventListener('pointerleave', onLeave, { passive: true });

    return () => {
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerleave', onLeave);
      slots.forEach((slot) => {
        slot.getAnimations().forEach((animation) => animation.cancel());
        slot.style.opacity = '0';
      });
    };
  }, [off]);

  const slotCount = Math.max(1, Math.min(maxVisible, Math.max(images.length, maxVisible)));

  return (
    <div ref={rootRef} style={{ position: 'relative', overflow: 'hidden', ...style }} {...rest}>
      {off ? null : (
        <div
          ref={poolRef}
          aria-hidden
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
        >
          {Array.from({ length: slotCount }, (_, slot) => (
            <div
              key={slot}
              style={{
                position: 'absolute',
                width: size,
                opacity: 0,
                willChange: 'transform, opacity',
                transform: 'translate(-50%, -50%)',
              }}
            >
              <img
                src={images[slot % images.length]}
                alt=""
                draggable={false}
                style={{
                  display: 'block',
                  width: '100%',
                  height: 'auto',
                  borderRadius: 10,
                  objectFit: 'cover',
                  userSelect: 'none',
                }}
              />
            </div>
          ))}
        </div>
      )}
      {children}
    </div>
  );
}
