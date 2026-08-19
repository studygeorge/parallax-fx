import { afterEach, describe, expect, it, vi } from 'vitest';
import { frameTaskCount, isLoopRunning, onFrame, wake } from './engine';

/**
 * Drive the loop by hand instead of waiting on real frames, so a test that
 * checks eleven frames of settling finishes in a millisecond.
 */
function useFakeFrames() {
  let now = 0;
  let pending: FrameRequestCallback | null = null;
  let nextHandle = 1;

  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    pending = callback;
    return nextHandle++;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {
    pending = null;
  });

  return {
    /** Run one frame, 16.7ms after the last one. */
    step(count = 1) {
      for (let i = 0; i < count; i += 1) {
        const callback = pending;
        if (!callback) return;
        pending = null;
        now += 16.6667;
        callback(now);
      }
    },
    get running() {
      return pending !== null;
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('onFrame', () => {
  it('runs one loop no matter how many tasks are registered', () => {
    const frames = useFakeFrames();
    const stopA = onFrame(() => true);
    const stopB = onFrame(() => true);
    const stopC = onFrame(() => true);

    expect(frameTaskCount()).toBe(3);
    frames.step(3);
    expect(frames.running).toBe(true);

    stopA();
    stopB();
    stopC();
    expect(frameTaskCount()).toBe(0);
    expect(isLoopRunning()).toBe(false);
  });

  it('hands every task the same frame delta, normalised to 60fps', () => {
    const frames = useFakeFrames();
    const seen: number[] = [];
    const stop = onFrame((dt) => {
      seen.push(dt);
      return true;
    });

    frames.step(3);
    stop();

    // The first frame has no previous timestamp to measure against.
    expect(seen[0]).toBe(1);
    expect(seen[1]).toBeCloseTo(1, 3);
    expect(seen[2]).toBeCloseTo(1, 3);
  });

  it('caps the delta so a backgrounded tab does not jump on return', () => {
    let now = 0;
    let pending: FrameRequestCallback | null = null;
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      pending = cb;
      return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', () => {
      pending = null;
    });

    const seen: number[] = [];
    const stop = onFrame((dt) => {
      seen.push(dt);
      return true;
    });

    const run = (advance: number) => {
      const cb = pending;
      if (!cb) return;
      pending = null;
      now += advance;
      cb(now);
    };

    run(16.6667);
    run(30_000); // half a minute in a background tab
    stop();

    expect(seen[1]).toBe(4);
  });
});

describe('a task that throws', () => {
  it('leaves the rest of the page animating', () => {
    const frames = useFakeFrames();
    // The error is rethrown on a timer so it reaches the console. Swallow it
    // here, otherwise it lands in the middle of some later test.
    vi.stubGlobal('setTimeout', () => 0);

    const stopBad = onFrame(() => {
      throw new Error('user callback blew up');
    });
    let ticks = 0;
    const stopGood = onFrame(() => {
      ticks += 1;
      return true;
    });

    frames.step(3);

    expect(ticks).toBe(3);
    expect(frameTaskCount()).toBe(1);
    expect(isLoopRunning()).toBe(true);

    stopBad();
    stopGood();
  });
});

describe('idle parking', () => {
  it('stops the loop once every task reports it has settled', () => {
    const frames = useFakeFrames();
    const stop = onFrame(() => false);

    expect(isLoopRunning()).toBe(true);
    frames.step(30);

    expect(isLoopRunning()).toBe(false);
    expect(frames.running).toBe(false);

    stop();
  });

  it('keeps running while a single task is still moving', () => {
    const frames = useFakeFrames();
    let moving = true;
    const stop = onFrame(() => moving);
    const stopIdle = onFrame(() => false);

    frames.step(40);
    expect(isLoopRunning()).toBe(true);

    moving = false;
    frames.step(30);
    expect(isLoopRunning()).toBe(false);

    stop();
    stopIdle();
  });

  it('restarts a parked loop on wake', () => {
    const frames = useFakeFrames();
    let ticks = 0;
    const stop = onFrame(() => {
      ticks += 1;
      return false;
    });

    frames.step(30);
    expect(isLoopRunning()).toBe(false);
    const parkedAt = ticks;

    wake();
    expect(isLoopRunning()).toBe(true);
    frames.step(1);
    expect(ticks).toBe(parkedAt + 1);

    stop();
  });

  it('does not start a loop when nothing is registered', () => {
    useFakeFrames();
    wake();
    expect(isLoopRunning()).toBe(false);
  });
});
