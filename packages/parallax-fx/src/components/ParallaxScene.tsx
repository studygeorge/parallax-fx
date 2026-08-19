import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import { onFrame } from '../core/engine';
import { acquireDeviceOrientation, acquirePointer, getPointer } from '../core/pointer';
import { createRectTracker } from '../core/rect';
import { clamp, damp, trim } from '../core/math';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useInViewFlag } from '../hooks/useInView';
import { useIsomorphicLayoutEffect } from '../core/ssr';

let warnedAboutMissingScene = false;

interface LayerEntry {
  element: HTMLElement;
  depth: number;
  rotate: number;
  scale: number;
  invert: boolean;
  x: number;
  y: number;
}

interface SceneApi {
  register(entry: LayerEntry): () => void;
}

const SceneContext = createContext<SceneApi | null>(null);

export interface ParallaxSceneProps extends HTMLAttributes<HTMLDivElement> {
  /** Travel in pixels for a layer at depth 1. */
  strength?: number;
  /** Catch up factor per frame, 0 to 1. Lower feels heavier. */
  damping?: number;
  /** Measure the pointer against the window, or against this scene's own box. */
  origin?: 'viewport' | 'element';
  /** Flip the direction for every layer at once. */
  invert?: boolean;
  /** Also react to phone tilt. */
  deviceOrientation?: boolean;
  disabled?: boolean;
  children?: ReactNode;
}

/**
 * A pointer driven scene. Put `ParallaxLayer` children inside and give each one
 * a depth.
 *
 * One scene means one frame task no matter how many layers it holds, and the
 * pointer is measured once per frame instead of once per layer.
 *
 * ```tsx
 * <ParallaxScene strength={50} style={{ position: 'relative' }}>
 *   <ParallaxLayer depth={0.25}><img src="sky.jpg" /></ParallaxLayer>
 *   <ParallaxLayer depth={0.7}><img src="hills.jpg" /></ParallaxLayer>
 *   <ParallaxLayer depth={1.4}><h1>Preikestolen</h1></ParallaxLayer>
 * </ParallaxScene>
 * ```
 */
export function ParallaxScene({
  strength = 40,
  damping = 0.08,
  origin = 'element',
  invert = false,
  deviceOrientation = false,
  disabled = false,
  children,
  style,
  ...rest
}: ParallaxSceneProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const layers = useRef(new Set<LayerEntry>());
  const reduced = useReducedMotion();
  const inView = useInViewFlag(rootRef);

  const settings = useRef({ strength, damping, origin, invert });
  settings.current = { strength, damping, origin, invert };

  const api = useMemo<SceneApi>(
    () => ({
      register(entry) {
        layers.current.add(entry);
        return () => {
          layers.current.delete(entry);
          entry.element.style.transform = '';
        };
      },
    }),
    [],
  );

  const off = reduced || disabled;

  useEffect(() => {
    if (off) return;

    const releasePointer = acquirePointer();
    const releaseOrientation = deviceOrientation ? acquireDeviceOrientation() : undefined;
    const rect = createRectTracker(() => rootRef.current);

    const stop = onFrame((dt) => {
      if (!inView.current || layers.current.size === 0) return;

      const config = settings.current;
      const pointer = getPointer();

      let nx = pointer.x;
      let ny = pointer.y;

      if (config.origin === 'element') {
        const box = rect.read();
        if (box && box.width > 0 && box.height > 0) {
          nx = clamp((pointer.clientX - (box.left + box.width / 2)) / (box.width / 2), -1, 1);
          ny = clamp((pointer.clientY - (box.top + box.height / 2)) / (box.height / 2), -1, 1);
        }
      }

      const sceneSign = config.invert ? -1 : 1;
      const distance = Math.min(1, Math.hypot(nx, ny));
      let moving = false;

      layers.current.forEach((layer) => {
        const sign = layer.invert ? -sceneSign : sceneSign;
        const targetX = nx * config.strength * layer.depth * sign;
        const targetY = ny * config.strength * layer.depth * sign;

        layer.x = damp(layer.x, targetX, config.damping, dt);
        layer.y = damp(layer.y, targetY, config.damping, dt);

        if (Math.abs(targetX - layer.x) > 0.05 || Math.abs(targetY - layer.y) > 0.05) {
          moving = true;
        }

        let transform = `translate3d(${trim(layer.x)}px, ${trim(layer.y)}px, 0)`;
        if (layer.rotate !== 0) transform += ` rotate(${trim(nx * layer.rotate * sign)}deg)`;
        if (layer.scale !== 0) transform += ` scale(${trim(1 + distance * layer.scale)})`;

        layer.element.style.transform = transform;
        layer.element.style.setProperty('--pfx-x', `${trim(layer.x)}px`);
        layer.element.style.setProperty('--pfx-y', `${trim(layer.y)}px`);
      });

      return moving;
    });

    return () => {
      stop();
      rect.destroy();
      releasePointer();
      releaseOrientation?.();
    };
  }, [off, deviceOrientation, inView]);

  const sceneStyle: CSSProperties = { position: 'relative', ...style };

  return (
    <SceneContext.Provider value={api}>
      <div ref={rootRef} style={sceneStyle} {...rest}>
        {children}
      </div>
    </SceneContext.Provider>
  );
}

export interface ParallaxLayerProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * How far this layer travels, relative to the scene's strength.
   * 0 pins it in place, 1 gives it the full travel, negative values send it the
   * other way. Distant things want small numbers, near things want large ones.
   */
  depth?: number;
  /** Degrees of tilt at full deflection. */
  rotate?: number;
  /** Extra scale at full deflection. */
  scale?: number;
  /** Flip this one layer against the rest of the scene. */
  invert?: boolean;
  children?: ReactNode;
}

/** A single depth inside a `ParallaxScene`. */
export function ParallaxLayer({
  depth = 1,
  rotate = 0,
  scale = 0,
  invert = false,
  children,
  style,
  ...rest
}: ParallaxLayerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const scene = useContext(SceneContext);
  const entry = useRef<LayerEntry | null>(null);

  useIsomorphicLayoutEffect(() => {
    const record = entry.current;
    if (!record) return;
    record.depth = depth;
    record.rotate = rotate;
    record.scale = scale;
    record.invert = invert;
  }, [depth, rotate, scale, invert]);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    if (!scene) {
      if (!warnedAboutMissingScene) {
        warnedAboutMissingScene = true;
        console.warn(
          '[parallax-fx] ParallaxLayer needs a ParallaxScene above it. Rendering it without motion.',
        );
      }
      return;
    }

    const record: LayerEntry = { element, depth, rotate, scale, invert, x: 0, y: 0 };
    entry.current = record;
    const unregister = scene.register(record);

    return () => {
      unregister();
      entry.current = null;
    };
    // The layer settings are pushed into the record by the effect above, so a
    // changed number never forces a re-register mid animation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene]);

  return (
    <div ref={ref} style={{ willChange: 'transform', ...style }} {...rest}>
      {children}
    </div>
  );
}
