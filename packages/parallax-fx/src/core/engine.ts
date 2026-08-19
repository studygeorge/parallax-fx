/**
 * A per frame callback.
 *
 * Return `true` while the effect is still moving. When every task on the loop
 * has reported that it has settled, the loop parks itself and stops burning
 * frames. Anything that can change a target, such as a pointer move or a
 * scroll, calls `wake()` to start it again.
 */
export type FrameTask = (dt: number) => boolean | void;

// A few frames of grace after the last movement, so a task that settles for one
// frame in the middle of a gesture does not have to pay for a restart.
const IDLE_FRAMES = 10;

const tasks = new Set<FrameTask>();
let frame = 0;
let previous = 0;
let idle = 0;

function tick(now: number): void {
  // dt is measured in 60fps frames, so damping factors behave the same on a
  // 60Hz laptop and a 165Hz gaming monitor. Capped so a backgrounded tab does
  // not produce one huge jump when it becomes visible again.
  const dt = previous === 0 ? 1 : Math.min((now - previous) / 16.6667, 4);
  previous = now;

  let moving = false;
  tasks.forEach((task) => {
    try {
      if (task(dt) === true) moving = true;
    } catch (error) {
      // A task that throws used to take the whole page down with it: the frame
      // id was never cleared, so `wake` thought the loop was still running and
      // nothing ever restarted it. Drop the one bad task and rethrow outside
      // the frame, where it shows up in the console like any other error.
      tasks.delete(task);
      setTimeout(() => {
        throw error;
      });
    }
  });

  idle = moving ? 0 : idle + 1;

  if (tasks.size > 0 && idle < IDLE_FRAMES) {
    frame = requestAnimationFrame(tick);
  } else {
    frame = 0;
  }
}

/** Start the loop, or reset the idle countdown if it is already running. */
export function wake(): void {
  idle = 0;
  if (frame === 0 && tasks.size > 0 && typeof window !== 'undefined') {
    previous = 0;
    frame = requestAnimationFrame(tick);
  }
}

/**
 * Register a per frame callback on the shared loop.
 *
 * Every effect in this library goes through here, so a page with forty
 * parallax elements still runs exactly one requestAnimationFrame chain, and an
 * idle page runs none at all.
 */
export function onFrame(task: FrameTask): () => void {
  if (typeof window === 'undefined') return () => {};

  tasks.add(task);
  wake();

  return () => {
    tasks.delete(task);
    if (tasks.size === 0 && frame !== 0) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };
}

/** Number of tasks currently on the loop. Handy in tests and dev tools. */
export function frameTaskCount(): number {
  return tasks.size;
}

/** Whether the loop is currently running. False means the page is at rest. */
export function isLoopRunning(): boolean {
  return frame !== 0;
}
