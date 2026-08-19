import { useEffect, useRef, useState } from 'react';
import type { ValueRef } from '../core/types';
import {
  acquireDeviceOrientation,
  acquirePointer,
  getPointer,
  subscribePointer,
  type PointerState,
} from '../core/pointer';

export interface UsePointerOptions {
  /** Also listen to phone tilt. Call `requestDeviceOrientationPermission()` first on iOS. */
  deviceOrientation?: boolean;
}

/**
 * Live pointer position without re-rendering anything.
 *
 * You get a ref that is updated in place, so read it inside `onFrame` or an
 * event handler. If you need the value in JSX, use `usePointerState`.
 *
 * ```tsx
 * const pointer = usePointer();
 * useEffect(() => onFrame(() => {
 *   el.current.style.setProperty('--x', String(pointer.current.x));
 * }), [pointer]);
 * ```
 */
export function usePointer({
  deviceOrientation = false,
}: UsePointerOptions = {}): ValueRef<Readonly<PointerState>> {
  const ref = useRef<Readonly<PointerState>>(getPointer());

  useEffect(() => {
    const releasePointer = acquirePointer();
    const releaseOrientation = deviceOrientation ? acquireDeviceOrientation() : undefined;
    return () => {
      releasePointer();
      releaseOrientation?.();
    };
  }, [deviceOrientation]);

  return ref;
}

/**
 * Pointer position as React state.
 *
 * This re-renders on every mouse move, which is fine for a readout or a debug
 * panel and a bad idea for anything that animates. Reach for `usePointer` in
 * that case.
 */
export function usePointerState(options: UsePointerOptions = {}): Readonly<PointerState> {
  usePointer(options);
  const [snapshot, setSnapshot] = useState<PointerState>(() => ({ ...getPointer() }));

  useEffect(() => subscribePointer((state) => setSnapshot({ ...state })), []);

  return snapshot;
}
