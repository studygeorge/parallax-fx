import { clamp } from './math';

/**
 * How deeply each card in a sticky stack is buried under the cards after it.
 *
 * A card starts getting covered the moment the next one appears at the bottom
 * of the viewport, and is fully covered by it once that card reaches its own
 * pin line. Depth is the sum of those arrivals for every card behind it, so the
 * first card in a stack of four ends up at depth 3 and the last one at 0.
 *
 * @param tops   Where each card would sit if nothing were sticky, in viewport coordinates.
 * @param pins   The y each card pins at.
 * @param height Viewport height.
 */
export function coverDepths(tops: number[], pins: number[], height: number): number[] {
  const count = tops.length;
  const depths = new Array<number>(count).fill(0);

  let running = 0;
  for (let index = count - 2; index >= 0; index -= 1) {
    const travel = height - pins[index + 1];
    const arrival = travel <= 0 ? 1 : clamp((height - tops[index + 1]) / travel, 0, 1);
    running += arrival;
    depths[index] = running;
  }

  return depths;
}
