export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

/**
 * Frame rate independent version of `current += (target - current) * factor`.
 *
 * The naive lerp moves twice as fast at 120fps as it does at 60fps, which is
 * why the same code can feel silky on one machine and twitchy on another.
 */
export function damp(current: number, target: number, factor: number, dt: number): number {
  if (factor >= 1) return target;
  return current + (target - current) * (1 - Math.pow(1 - factor, dt));
}

/** Trim to three decimals so we do not push pointless precision into the DOM. */
export function trim(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

/** Map a value from one range to another and clamp it to the output range. */
export function mapRange(
  value: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number,
): number {
  if (inMax === inMin) return outMin;
  const t = clamp((value - inMin) / (inMax - inMin), 0, 1);
  return outMin + (outMax - outMin) * t;
}
