import { useEffect, useRef, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { onFrame } from '../core/engine';
import { acquirePointer, getPointer } from '../core/pointer';
import { createRectTracker } from '../core/rect';
import { damp, trim } from '../core/math';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useInViewFlag } from '../hooks/useInView';

export interface SpotlightProps extends HTMLAttributes<HTMLDivElement> {
  /** Diameter of the light in pixels. */
  size?: number;
  /** Any CSS colour. Alpha in the colour is what controls the intensity. */
  color?: string;
  /** How far the light spills past its radius, 0 to 1. Higher is softer. */
  softness?: number;
  /** Catch up factor per frame, 0 to 1. */
  damping?: number;
  /** Blend mode for the light layer. `overlay` and `soft-light` sit well on photos. */
  blendMode?: CSSProperties['mixBlendMode'];
  /** Keep the light under the children instead of over them. */
  behind?: boolean;
  /** Reveal the light on hover only, or keep it on all the time. */
  hoverOnly?: boolean;
  disabled?: boolean;
  children?: ReactNode;
}

/**
 * A soft light that follows the pointer across a card or a photo.
 *
 * The gradient itself is static CSS driven by custom properties, so the frame
 * task only writes three numbers and the browser never re-parses a background
 * string.
 *
 * ```tsx
 * <Spotlight size={420} color="rgba(120,200,255,0.35)" blendMode="soft-light">
 *   <img src="photo.jpg" alt="" />
 * </Spotlight>
 * ```
 */
export function Spotlight({
  size = 360,
  color = 'rgba(255,255,255,0.35)',
  softness = 0.7,
  damping = 0.16,
  blendMode = 'soft-light',
  behind = false,
  hoverOnly = true,
  disabled = false,
  children,
  style,
  ...rest
}: SpotlightProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const lightRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const inView = useInViewFlag(rootRef);

  const settings = useRef({ damping, hoverOnly });
  settings.current = { damping, hoverOnly };

  const off = reduced || disabled;

  useEffect(() => {
    const light = lightRef.current;
    if (!light || off) return;

    const release = acquirePointer();
    const rect = createRectTracker(() => rootRef.current);

    let x = 0;
    let y = 0;
    let alpha = 0;
    let started = false;

    const stop = onFrame((dt) => {
      if (!inView.current) return;

      const config = settings.current;
      const box = rect.read();
      if (!box) return;

      const pointer = getPointer();
      const localX = pointer.clientX - box.left;
      const localY = pointer.clientY - box.top;
      const inside =
        pointer.active && localX >= 0 && localY >= 0 && localX <= box.width && localY <= box.height;

      if (!started) {
        // Start the light where the pointer already is, otherwise it swoops in
        // from the top left corner the first time you hover.
        x = localX;
        y = localY;
        started = true;
      }

      const targetAlpha = config.hoverOnly ? (inside ? 1 : 0) : 1;

      x = damp(x, localX, config.damping, dt);
      y = damp(y, localY, config.damping, dt);
      alpha = damp(alpha, targetAlpha, config.damping, dt);

      light.style.setProperty('--pfx-light-x', `${trim(x)}px`);
      light.style.setProperty('--pfx-light-y', `${trim(y)}px`);
      light.style.opacity = String(trim(alpha));

      // A light that is fully faded out has nothing left to settle, wherever the
      // pointer happens to be.
      if (alpha < 0.005 && targetAlpha === 0) return false;

      return (
        Math.abs(localX - x) > 0.05 ||
        Math.abs(localY - y) > 0.05 ||
        Math.abs(targetAlpha - alpha) > 0.005
      );
    });

    return () => {
      stop();
      rect.destroy();
      release();
    };
  }, [off, inView]);

  const stop = Math.round(softness * 100);

  return (
    <div ref={rootRef} style={{ position: 'relative', ...style }} {...rest}>
      {behind ? null : children}
      {off ? null : (
        <div
          ref={lightRef}
          aria-hidden
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0,
            pointerEvents: 'none',
            borderRadius: 'inherit',
            mixBlendMode: blendMode,
            zIndex: behind ? 0 : 2,
            background:
              `radial-gradient(${size}px circle at var(--pfx-light-x, 50%) var(--pfx-light-y, 50%),` +
              ` ${color}, transparent ${stop}%)`,
          }}
        />
      )}
      {behind ? children : null}
    </div>
  );
}
