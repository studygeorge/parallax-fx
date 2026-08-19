import { clamp } from './math';
import { wake } from './engine';

export interface PointerState {
  /** Horizontal position normalised against the viewport: -1 at the left edge, 1 at the right. */
  x: number;
  /** Vertical position normalised against the viewport: -1 at the top, 1 at the bottom. */
  y: number;
  /** Raw client coordinates in CSS pixels. */
  clientX: number;
  clientY: number;
  /** False until the visitor actually moves a pointer, and again after it leaves the window. */
  active: boolean;
  /** True while the input is coming from device orientation rather than a real pointer. */
  fromOrientation: boolean;
}

const state: PointerState = {
  x: 0,
  y: 0,
  clientX: 0,
  clientY: 0,
  active: false,
  fromOrientation: false,
};

type Listener = (state: Readonly<PointerState>) => void;

const listeners = new Set<Listener>();
let holders = 0;
let orientationHolders = 0;

function emit(): void {
  listeners.forEach((listener) => listener(state));
}

function write(clientX: number, clientY: number, fromOrientation: boolean): void {
  state.clientX = clientX;
  state.clientY = clientY;
  state.x = (clientX / window.innerWidth) * 2 - 1;
  state.y = (clientY / window.innerHeight) * 2 - 1;
  state.active = true;
  state.fromOrientation = fromOrientation;
  wake();
  emit();
}

function handleMove(event: PointerEvent): void {
  write(event.clientX, event.clientY, false);
}

function handleLeave(): void {
  // Drift back to the middle instead of freezing wherever the cursor left.
  state.x = 0;
  state.y = 0;
  state.clientX = window.innerWidth / 2;
  state.clientY = window.innerHeight / 2;
  state.active = false;
  wake();
  emit();
}

function handleOrientation(event: DeviceOrientationEvent): void {
  if (state.active && !state.fromOrientation) return;
  const gamma = event.gamma ?? 0; // left to right tilt, -90..90
  const beta = event.beta ?? 0; // front to back tilt, -180..180
  const x = clamp(gamma / 35, -1, 1);
  const y = clamp((beta - 45) / 35, -1, 1);
  write(
    ((x + 1) / 2) * window.innerWidth,
    ((y + 1) / 2) * window.innerHeight,
    true,
  );
}

/**
 * Start listening to the pointer, reference counted.
 *
 * Ten components calling this still means one `pointermove` listener on the
 * window. Call the returned function on unmount.
 */
export function acquirePointer(): () => void {
  if (typeof window === 'undefined') return () => {};

  holders += 1;
  if (holders === 1) {
    state.clientX = window.innerWidth / 2;
    state.clientY = window.innerHeight / 2;
    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerdown', handleMove, { passive: true });
    document.addEventListener('pointerleave', handleLeave, { passive: true });
    window.addEventListener('blur', handleLeave);
  }

  let released = false;
  return () => {
    if (released) return;
    released = true;
    holders -= 1;
    if (holders === 0) {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerdown', handleMove);
      document.removeEventListener('pointerleave', handleLeave);
      window.removeEventListener('blur', handleLeave);
    }
  };
}

/** Current pointer state. Read it inside a frame task, do not store it in React state. */
export function getPointer(): Readonly<PointerState> {
  return state;
}

/** Subscribe to raw pointer updates. Fires on every move, so keep the callback cheap. */
export function subscribePointer(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Feed phone tilt into the same store so parallax scenes keep working on touch
 * devices. iOS needs `DeviceOrientationEvent.requestPermission()` from a real
 * user gesture first, which is why this is opt in rather than automatic.
 */
export function acquireDeviceOrientation(): () => void {
  if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
    return () => {};
  }

  orientationHolders += 1;
  if (orientationHolders === 1) {
    window.addEventListener('deviceorientation', handleOrientation, { passive: true });
  }

  let released = false;
  return () => {
    if (released) return;
    released = true;
    orientationHolders -= 1;
    if (orientationHolders === 0) {
      window.removeEventListener('deviceorientation', handleOrientation);
    }
  };
}

/** Ask iOS for motion access. Must be called from a click or touch handler. */
export async function requestDeviceOrientationPermission(): Promise<boolean> {
  const ctor = (
    globalThis as unknown as {
      DeviceOrientationEvent?: { requestPermission?: () => Promise<PermissionState | string> };
    }
  ).DeviceOrientationEvent;

  if (!ctor?.requestPermission) return true;
  try {
    const result = await ctor.requestPermission();
    return result === 'granted';
  } catch {
    return false;
  }
}
