import { describe, expect, it } from 'vitest';
import { coverDepths } from './stack';

describe('coverDepths', () => {
  it('leaves a lone card uncovered', () => {
    expect(coverDepths([0], [0], 1000)).toEqual([0]);
  });

  it('reports nothing while the next card is still below the fold', () => {
    expect(coverDepths([0, 1000], [0, 0], 1000)).toEqual([0, 0]);
  });

  it('counts a full cover once the next card reaches its pin', () => {
    expect(coverDepths([0, 0], [0, 0], 1000)).toEqual([1, 0]);
  });

  it('counts every card behind, so the bottom of a stack sinks furthest', () => {
    expect(coverDepths([-2000, -1000, 0], [0, 0, 0], 1000)).toEqual([2, 1, 0]);
  });

  it('measures arrival against the distance to that card own pin', () => {
    // Card two travels from y=1000 to y=100, so y=550 is exactly halfway.
    expect(coverDepths([0, 550], [0, 100], 1000)).toEqual([0.5, 0]);
  });

  it('never counts a card that has scrolled past as more than one', () => {
    expect(coverDepths([0, -5000], [0, 0], 1000)).toEqual([1, 0]);
  });
});
