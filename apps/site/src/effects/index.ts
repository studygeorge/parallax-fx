import { pointerEffects } from './pointer';
import { scrollEffects } from './scroll';
import type { Effect } from '../lib/types';

export const effects: Effect[] = [...pointerEffects, ...scrollEffects];
export type { Effect };
