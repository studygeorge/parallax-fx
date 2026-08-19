import { useEffect, useRef, type HTMLAttributes, type ReactNode } from 'react';
import { onFrame } from '../core/engine';
import { acquirePointer, getPointer } from '../core/pointer';
import { createRectTracker } from '../core/rect';
import { damp, trim } from '../core/math';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useInViewFlag } from '../hooks/useInView';

export interface MagneticProps extends HTMLAttributes<HTMLDivElement> {
  /** How close the pointer has to get, in pixels from the element's centre. */
  radius?: number;
  /** How far the element travels, as a fraction of the pointer's offset. 0.3 to 0.5 feels right. */
  strength?: number;
  /** Catch up factor per frame, 0 to 1. */
  damping?: number;
  /** Scale while the pointer is inside the radius. */
  scale?: number;
  /** Move the label a little further than the button for a layered feel. */
  contentStrength?: number;
  disabled?: boolean;
  children?: ReactNode;
}

/**
 * A button that leans towards the pointer as it approaches.
 *
 * The pull fades with distance instead of snapping on at the radius edge, so
 * you do not get the jolt that a plain threshold gives you.
 *
 * ```tsx
 * <Magnetic radius={140} strength={0.4}>
 *   <button>Get in touch</button>
 * </Magnetic>
 * ```
 */
export function Magnetic({
  radius = 120,
  strength = 0.35,
  damping = 0.15,
  scale = 1,
  contentStrength = 0,
  disabled = false,
  children,
  style,
  ...rest
}: MagneticProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const inView = useInViewFlag(rootRef);

  const settings = useRef({ radius, strength, damping, scale, contentStrength });
  settings.current = { radius, strength, damping, scale, contentStrength };

  const off = reduced || disabled;

  useEffect(() => {
    const element = rootRef.current;
    if (!element || off) return;

    const release = acquirePointer();
    const rect = createRectTracker(() => rootRef.current);

    let x = 0;
    let y = 0;
    let currentScale = 1;
    let contentX = 0;
    let contentY = 0;

    const stop = onFrame((dt) => {
      if (!inView.current) return;

      const config = settings.current;
      const box = rect.read();
      if (!box) return;

      const pointer = getPointer();
      const dx = pointer.clientX - (box.left + box.width / 2);
      const dy = pointer.clientY - (box.top + box.height / 2);
      const distance = Math.hypot(dx, dy);

      // Falls off to nothing at the edge of the radius rather than cutting out.
      const pull = pointer.active && distance < config.radius ? 1 - distance / config.radius : 0;

      const targetX = dx * config.strength * pull;
      const targetY = dy * config.strength * pull;
      const targetScale = 1 + (config.scale - 1) * pull;

      x = damp(x, targetX, config.damping, dt);
      y = damp(y, targetY, config.damping, dt);
      currentScale = damp(currentScale, targetScale, config.damping, dt);

      element.style.transform =
        `translate3d(${trim(x)}px, ${trim(y)}px, 0) scale(${trim(currentScale)})`;

      const content = contentRef.current;
      if (content && config.contentStrength !== 0) {
        contentX = damp(contentX, dx * config.contentStrength * pull, config.damping, dt);
        contentY = damp(contentY, dy * config.contentStrength * pull, config.damping, dt);
        content.style.transform = `translate3d(${trim(contentX)}px, ${trim(contentY)}px, 0)`;
      }

      return (
        Math.abs(targetX - x) > 0.05 ||
        Math.abs(targetY - y) > 0.05 ||
        Math.abs(targetScale - currentScale) > 0.001
      );
    });

    element.style.willChange = 'transform';

    return () => {
      stop();
      rect.destroy();
      release();
      element.style.willChange = '';
      element.style.transform = '';
    };
  }, [off, inView]);

  return (
    <div ref={rootRef} style={{ display: 'inline-block', ...style }} {...rest}>
      <div ref={contentRef} style={{ display: 'inline-block' }}>
        {children}
      </div>
    </div>
  );
}
