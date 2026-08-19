import { useEffect, useRef, type HTMLAttributes, type ReactNode } from 'react';
import { onFrame } from '../core/engine';
import { acquirePointer, getPointer } from '../core/pointer';
import { createRectTracker } from '../core/rect';
import { clamp, damp, trim } from '../core/math';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useInViewFlag } from '../hooks/useInView';

export interface Tilt3DProps extends HTMLAttributes<HTMLDivElement> {
  /** Maximum tilt in degrees at the corners. Above 20 it starts to look like a gimmick. */
  max?: number;
  /** Depth of the perspective in pixels. Smaller is more dramatic. */
  perspective?: number;
  /** Scale while the pointer is over the card. */
  scale?: number;
  /** Catch up factor per frame, 0 to 1. */
  damping?: number;
  /** Tilt away from the pointer instead of towards it. */
  reverse?: boolean;
  /** Add a moving highlight that tracks the pointer. */
  glare?: boolean;
  /** Strength of that highlight, 0 to 1. */
  glareOpacity?: number;
  /** Lift the card towards the viewer in pixels while hovered. */
  lift?: number;
  disabled?: boolean;
  children?: ReactNode;
}

/**
 * A card that tilts in 3D under the pointer.
 *
 * The tilt only engages while the pointer is actually over the element and
 * eases back to flat when it leaves, so a grid of these does not feel like it
 * is twitching at you from across the page.
 *
 * ```tsx
 * <Tilt3D max={14} glare>
 *   <img src="photo.jpg" alt="" />
 * </Tilt3D>
 * ```
 */
export function Tilt3D({
  max = 12,
  perspective = 900,
  scale = 1.03,
  damping = 0.12,
  reverse = false,
  glare = false,
  glareOpacity = 0.35,
  lift = 0,
  disabled = false,
  children,
  style,
  ...rest
}: Tilt3DProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const inView = useInViewFlag(rootRef);

  const settings = useRef({ max, scale, damping, reverse, glareOpacity, lift });
  settings.current = { max, scale, damping, reverse, glareOpacity, lift };

  const off = reduced || disabled;

  useEffect(() => {
    const inner = innerRef.current;
    if (!inner || off) return;

    const release = acquirePointer();
    const rect = createRectTracker(() => rootRef.current);

    let rotX = 0;
    let rotY = 0;
    let currentScale = 1;
    let currentLift = 0;
    let glareAlpha = 0;

    const stop = onFrame((dt) => {
      if (!inView.current) return;

      const config = settings.current;
      const box = rect.read();
      if (!box || box.width === 0 || box.height === 0) return;

      const pointer = getPointer();
      const nx = (pointer.clientX - (box.left + box.width / 2)) / (box.width / 2);
      const ny = (pointer.clientY - (box.top + box.height / 2)) / (box.height / 2);
      const inside = pointer.active && Math.abs(nx) <= 1 && Math.abs(ny) <= 1;

      const sign = config.reverse ? -1 : 1;
      const targetX = inside ? clamp(-ny, -1, 1) * config.max * sign : 0;
      const targetY = inside ? clamp(nx, -1, 1) * config.max * sign : 0;

      rotX = damp(rotX, targetX, config.damping, dt);
      rotY = damp(rotY, targetY, config.damping, dt);
      currentScale = damp(currentScale, inside ? config.scale : 1, config.damping, dt);
      currentLift = damp(currentLift, inside ? config.lift : 0, config.damping, dt);

      inner.style.transform =
        `rotateX(${trim(rotX)}deg) rotateY(${trim(rotY)}deg) ` +
        `translateZ(${trim(currentLift)}px) scale(${trim(currentScale)})`;

      const glareElement = glareRef.current;
      if (glareElement) {
        glareAlpha = damp(glareAlpha, inside ? config.glareOpacity : 0, config.damping, dt);
        glareElement.style.setProperty('--pfx-glare-x', `${trim(((nx + 1) / 2) * 100)}%`);
        glareElement.style.setProperty('--pfx-glare-y', `${trim(((ny + 1) / 2) * 100)}%`);
        glareElement.style.opacity = String(trim(glareAlpha));
      }

      return (
        Math.abs(targetX - rotX) > 0.01 ||
        Math.abs(targetY - rotY) > 0.01 ||
        Math.abs((inside ? config.scale : 1) - currentScale) > 0.001 ||
        Math.abs((inside ? config.lift : 0) - currentLift) > 0.05
      );
    });

    inner.style.willChange = 'transform';

    return () => {
      stop();
      rect.destroy();
      release();
      inner.style.willChange = '';
      inner.style.transform = '';
    };
  }, [off, inView]);

  return (
    <div ref={rootRef} style={{ perspective: `${perspective}px`, ...style }} {...rest}>
      <div
        ref={innerRef}
        style={{
          position: 'relative',
          transformStyle: 'preserve-3d',
          borderRadius: 'inherit',
        }}
      >
        {children}
        {glare && !off ? (
          <div
            ref={glareRef}
            aria-hidden
            style={{
              position: 'absolute',
              inset: 0,
              opacity: 0,
              pointerEvents: 'none',
              borderRadius: 'inherit',
              background:
                'radial-gradient(circle at var(--pfx-glare-x, 50%) var(--pfx-glare-y, 50%),' +
                ' rgba(255,255,255,0.9), rgba(255,255,255,0) 55%)',
              mixBlendMode: 'soft-light',
            }}
          />
        ) : null}
      </div>
    </div>
  );
}
