import { describe, expect, it } from 'vitest';
import { clamp, damp, lerp, mapRange, trim } from './math';

describe('damp', () => {
  it('lands in the same place whatever the frame rate', () => {
    // One 60fps frame against two 120fps frames covering the same wall time.
    const slow = damp(0, 100, 0.1, 1);
    const fast = damp(damp(0, 100, 0.1, 0.5), 100, 0.1, 0.5);
    expect(fast).toBeCloseTo(slow, 6);
  });

  it('converges on the target instead of overshooting it', () => {
    let value = 0;
    for (let i = 0; i < 200; i += 1) value = damp(value, 50, 0.12, 1);
    expect(value).toBeCloseTo(50, 6);
    expect(value).toBeLessThanOrEqual(50);
  });

  it('snaps straight to the target when damping is off', () => {
    expect(damp(0, 42, 1, 1)).toBe(42);
  });
});

describe('clamp', () => {
  it('holds the value inside the range', () => {
    expect(clamp(-5, -1, 1)).toBe(-1);
    expect(clamp(5, -1, 1)).toBe(1);
    expect(clamp(0.4, -1, 1)).toBe(0.4);
  });
});

describe('trim', () => {
  it('keeps three decimals', () => {
    expect(trim(1.23456)).toBe(1.235);
    expect(trim(-0.00049)).toBe(-0);
  });
});

describe('lerp and mapRange', () => {
  it('interpolates between the ends', () => {
    expect(lerp(0, 10, 0.25)).toBe(2.5);
  });

  it('remaps and clamps to the output range', () => {
    expect(mapRange(5, 0, 10, 0, 100)).toBe(50);
    expect(mapRange(-5, 0, 10, 0, 100)).toBe(0);
    expect(mapRange(50, 0, 10, 0, 100)).toBe(100);
  });

  it('does not divide by zero on an empty input range', () => {
    expect(mapRange(5, 3, 3, 7, 9)).toBe(7);
  });
});
