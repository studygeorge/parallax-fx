import { beforeEach, describe, expect, it, vi } from 'vitest';
import { acquirePointer, getPointer, subscribePointer } from './pointer';

// jsdom has no PointerEvent, and the handler only reads the two coordinates.
function move(clientX: number, clientY: number) {
  window.dispatchEvent(new MouseEvent('pointermove', { clientX, clientY }));
}

beforeEach(() => {
  window.innerWidth = 1000;
  window.innerHeight = 500;
});

describe('acquirePointer', () => {
  it('attaches the window listener once however many holders there are', () => {
    const add = vi.spyOn(window, 'addEventListener');
    const remove = vi.spyOn(window, 'removeEventListener');

    const releaseA = acquirePointer();
    const releaseB = acquirePointer();
    const releaseC = acquirePointer();

    const moves = add.mock.calls.filter(([type]) => type === 'pointermove');
    expect(moves).toHaveLength(1);

    releaseA();
    releaseB();
    expect(remove.mock.calls.filter(([type]) => type === 'pointermove')).toHaveLength(0);

    releaseC();
    expect(remove.mock.calls.filter(([type]) => type === 'pointermove')).toHaveLength(1);

    add.mockRestore();
    remove.mockRestore();
  });

  it('ignores a second release from the same holder', () => {
    const releaseA = acquirePointer();
    const releaseB = acquirePointer();
    const remove = vi.spyOn(window, 'removeEventListener');

    releaseA();
    releaseA();
    releaseA();
    // The double release must not have dropped B's listener along with it.
    expect(remove.mock.calls.filter(([type]) => type === 'pointermove')).toHaveLength(0);

    releaseB();
    expect(remove.mock.calls.filter(([type]) => type === 'pointermove')).toHaveLength(1);
    remove.mockRestore();
  });
});

describe('pointer state', () => {
  it('normalises the position to -1 at the top left and 1 at the bottom right', () => {
    const release = acquirePointer();

    move(0, 0);
    expect(getPointer().x).toBeCloseTo(-1, 6);
    expect(getPointer().y).toBeCloseTo(-1, 6);

    move(1000, 500);
    expect(getPointer().x).toBeCloseTo(1, 6);
    expect(getPointer().y).toBeCloseTo(1, 6);

    move(500, 250);
    expect(getPointer().x).toBeCloseTo(0, 6);
    expect(getPointer().y).toBeCloseTo(0, 6);

    release();
  });

  it('stays inactive until the visitor actually moves something', async () => {
    // The store is a module singleton, so this needs a copy no other test in
    // the file has already moved.
    vi.resetModules();
    const fresh = await import('./pointer');

    expect(fresh.getPointer().active).toBe(false);

    const release = fresh.acquirePointer();
    window.dispatchEvent(new MouseEvent('pointermove', { clientX: 120, clientY: 90 }));

    expect(fresh.getPointer().active).toBe(true);
    expect(fresh.getPointer().clientX).toBe(120);
    release();
  });

  it('drifts back to the middle when the pointer leaves the window', () => {
    const release = acquirePointer();
    move(1000, 500);

    window.dispatchEvent(new Event('blur'));

    expect(getPointer().x).toBe(0);
    expect(getPointer().y).toBe(0);
    expect(getPointer().active).toBe(false);
    release();
  });
});

describe('subscribePointer', () => {
  it('fires on every move and stops after unsubscribing', () => {
    const release = acquirePointer();
    const listener = vi.fn();
    const unsubscribe = subscribePointer(listener);

    move(10, 10);
    move(20, 20);
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    move(30, 30);
    expect(listener).toHaveBeenCalledTimes(2);

    release();
  });
});
