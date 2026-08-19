import { pointerEffects } from './pointer';
import { scrollEffects } from './scroll';
import { sectionEffects } from './sections';
import type { Effect } from '../lib/types';

export const effects: Effect[] = [...pointerEffects, ...scrollEffects, ...sectionEffects];
export type { Effect };
