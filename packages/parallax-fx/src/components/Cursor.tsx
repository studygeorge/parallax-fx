import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { onFrame, wake } from '../core/engine';
import { acquirePointer, getPointer } from '../core/pointer';
import { damp, trim } from '../core/math';
import { useReducedMotion } from '../hooks/useReducedMotion';

export interface CursorProps {
  /** Diameter of the trailing ring, in pixels. */
  size?: number;
  /** Diameter of the dot that sits exactly on the pointer. Set to 0 to drop it. */
  dotSize?: number;
  color?: string;
  /** Catch up factor per frame for the ring, 0 to 1. Lower means more lag. */
  damping?: number;
  /** How much the ring grows over something interactive. */
  hoverScale?: number;
  /** What counts as interactive. */
  hoverSelector?: string;
  /** `difference` reads on both light and dark backgrounds without any extra work. */
  blend?: CSSProperties['mixBlendMode'];
  /** Hide the real cursor while this one is on screen. */
  hideNative?: boolean;
  zIndex?: number;
  disabled?: boolean;
}

/**
 * A cursor that trails behind the real one and swells over links.
 *
 * The ring and the dot are two elements on the same shared frame loop as every
 * other effect in this package, which is the part that is usually done badly:
 * most custom cursors start their own `requestAnimationFrame` and then a page
 * with a cursor and a parallax scene runs two loops fighting over the same
 * frame.
 *
 * It refuses to mount on anything without a fine pointer, so phones and tablets
 * get nothing rather than a ring stuck in a corner.
 *
 * ```tsx
 * <Cursor hoverSelector="a, button, [data-cursor]" />
 * ```
 */
export function Cursor({
  size = 34,
  dotSize = 6,
  color = '#ffffff',
  damping = 0.2,
  hoverScale = 1.9,
  hoverSelector = 'a, button, [data-cursor]',
  blend = 'difference',
  hideNative = true,
  zIndex = 90,
  disabled = false,
}: CursorProps) {
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const hovering = useRef(false);
  const [fine, setFine] = useState(false);

  const reduced = useReducedMotion();

  const settings = useRef({ size, dotSize, damping, hoverScale });
  settings.current = { size, dotSize, damping, hoverScale };

  useEffect(() => {
    // A trailing ring is noise without a real pointing device, and on touch it
    // would just sit wherever the last tap landed.
    setFine(window.matchMedia('(pointer: fine)').matches);
  }, []);

  const off = reduced || disabled || !fine;

  useEffect(() => {
    const ring = ringRef.current;
    if (!ring || off) return;

    const dot = dotRef.current;
    const release = acquirePointer();

    const pointer = getPointer();
    let x = pointer.clientX;
    let y = pointer.clientY;
    let scale = 1;

    const onOver = (event: Event) => {
      const target = event.target as Element | null;
      hovering.current = Boolean(target?.closest?.(hoverSelector));
      wake();
    };
    document.addEventListener('pointerover', onOver, { passive: true });

    let previousCursor = '';
    if (hideNative) {
      previousCursor = document.documentElement.style.cursor;
      document.documentElement.style.cursor = 'none';
    }

    const stop = onFrame((dt) => {
      const config = settings.current;
      const now = getPointer();
      const targetScale = hovering.current ? config.hoverScale : 1;

      x = damp(x, now.clientX, config.damping, dt);
      y = damp(y, now.clientY, config.damping, dt);
      scale = damp(scale, targetScale, config.damping, dt);

      const visible = now.active ? '1' : '0';

      ring.style.opacity = visible;
      ring.style.transform =
        `translate3d(${trim(x - config.size / 2)}px, ${trim(y - config.size / 2)}px, 0)` +
        ` scale(${trim(scale)})`;

      if (dot) {
        dot.style.opacity = visible;
        // The dot is the honest one, it sits exactly where the pointer is.
        dot.style.transform =
          `translate3d(${trim(now.clientX - config.dotSize / 2)}px,` +
          ` ${trim(now.clientY - config.dotSize / 2)}px, 0)`;
      }

      return (
        Math.abs(now.clientX - x) > 0.05 ||
        Math.abs(now.clientY - y) > 0.05 ||
        Math.abs(targetScale - scale) > 0.001
      );
    });

    return () => {
      stop();
      release();
      document.removeEventListener('pointerover', onOver);
      if (hideNative) document.documentElement.style.cursor = previousCursor;
    };
  }, [off, hoverSelector, hideNative]);

  if (off) return null;

  const base: CSSProperties = {
    position: 'fixed',
    left: 0,
    top: 0,
    borderRadius: '50%',
    pointerEvents: 'none',
    mixBlendMode: blend,
    willChange: 'transform',
    opacity: 0,
    zIndex,
  };

  return createPortal(
    <>
      <div
        ref={ringRef}
        aria-hidden="true"
        style={{ ...base, width: size, height: size, border: `1px solid ${color}` }}
      />
      {dotSize > 0 && (
        <div
          ref={dotRef}
          aria-hidden="true"
          style={{ ...base, width: dotSize, height: dotSize, background: color }}
        />
      )}
    </>,
    document.body,
  );
}
