import { useEffect, useRef } from 'react';
import { onFrame } from '../core/engine';
import type { ParallaxRef } from '../core/types';
import { acquireDeviceOrientation, acquirePointer, getPointer } from '../core/pointer';
import { createRectTracker } from '../core/rect';
import { clamp, damp, trim } from '../core/math';
import { useReducedMotion } from './useReducedMotion';
import { useInViewFlag } from './useInView';

export interface MouseParallaxOptions {
  /** Travel in pixels at full deflection. Backgrounds like 10 to 20, floating cards 30 to 60. */
  strength?: number;
  /** Vertical travel, when you want it different from the horizontal one. */
  strengthY?: number;
  /** How quickly the element catches up, 0 to 1. Lower is heavier. 0.08 is a good start. */
  damping?: number;
  /** Degrees of tilt at full deflection. */
  rotate?: number;
  /** Extra scale at full deflection, so 0.05 means it grows to 1.05. */
  scale?: number;
  /** Move against the pointer instead of with it. */
  invert?: boolean;
  /** Measure the pointer against the whole window or against this element's own box. */
  origin?: 'viewport' | 'element';
  axis?: 'both' | 'x' | 'y';
  /** Turn the effect off without changing the component tree. */
  disabled?: boolean;
  /** Also react to phone tilt. */
  deviceOrientation?: boolean;
  /**
   * Write `transform` on the element. Set to false when you want to compose the
   * motion yourself from the `--pfx-x` and `--pfx-y` custom properties.
   */
  applyTransform?: boolean;
}

/**
 * Make any element drift after the pointer.
 *
 * ```tsx
 * const ref = useMouseParallax({ strength: 40 });
 * return <img ref={ref} src="card.jpg" />;
 * ```
 *
 * The element also gets `--pfx-x` and `--pfx-y` custom properties in pixels,
 * which is the escape hatch when you need your own transform.
 */
export function useMouseParallax<T extends HTMLElement = HTMLDivElement>(
  options: MouseParallaxOptions = {},
): ParallaxRef<T> {
  const ref = useRef<T>(null);
  const reduced = useReducedMotion();
  const inView = useInViewFlag(ref);

  // Keep the latest options in a ref so changing a number does not tear down
  // and rebuild the whole frame task mid animation.
  const settings = useRef(options);
  settings.current = options;

  const off = reduced || options.disabled === true;
  const wantsOrientation = options.deviceOrientation === true;

  useEffect(() => {
    const element = ref.current;
    if (!element || off) return;

    const releasePointer = acquirePointer();
    const releaseOrientation = wantsOrientation ? acquireDeviceOrientation() : undefined;
    const rect = createRectTracker(() => ref.current);

    let x = 0;
    let y = 0;

    const stop = onFrame((dt) => {
      if (!inView.current) return;

      const {
        strength = 30,
        strengthY,
        damping = 0.08,
        rotate = 0,
        scale = 0,
        invert = false,
        origin = 'viewport',
        axis = 'both',
        applyTransform = true,
      } = settings.current;

      const pointer = getPointer();
      let nx = pointer.x;
      let ny = pointer.y;

      if (origin === 'element') {
        const box = rect.read();
        if (box && box.width > 0 && box.height > 0) {
          nx = clamp((pointer.clientX - (box.left + box.width / 2)) / (box.width / 2), -1, 1);
          ny = clamp((pointer.clientY - (box.top + box.height / 2)) / (box.height / 2), -1, 1);
        }
      }

      const sign = invert ? -1 : 1;
      const targetX = axis === 'y' ? 0 : nx * strength * sign;
      const targetY = axis === 'x' ? 0 : ny * (strengthY ?? strength) * sign;

      x = damp(x, targetX, damping, dt);
      y = damp(y, targetY, damping, dt);

      element.style.setProperty('--pfx-x', `${trim(x)}px`);
      element.style.setProperty('--pfx-y', `${trim(y)}px`);

      const moving = Math.abs(targetX - x) > 0.05 || Math.abs(targetY - y) > 0.05;

      if (!applyTransform) return moving;

      let transform = `translate3d(${trim(x)}px, ${trim(y)}px, 0)`;
      if (rotate !== 0) transform += ` rotate(${trim(nx * rotate * sign)}deg)`;
      if (scale !== 0) {
        const distance = Math.min(1, Math.hypot(nx, ny));
        transform += ` scale(${trim(1 + distance * scale)})`;
      }
      element.style.transform = transform;

      return moving;
    });

    element.style.willChange = 'transform';

    return () => {
      stop();
      rect.destroy();
      releasePointer();
      releaseOrientation?.();
      element.style.willChange = '';
      element.style.transform = '';
    };
  }, [off, wantsOrientation, inView]);

  return ref;
}
