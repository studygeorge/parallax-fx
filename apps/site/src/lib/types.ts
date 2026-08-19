import type { ComponentType } from 'react';

export interface Effect {
  id: string;
  title: string;
  badge: string;
  tagline: string;
  /** The snippet shown next to the demo, kept close to what the demo actually runs. */
  code: string;
  /** A prompt you can hand to an AI assistant to get the same thing in your own project. */
  prompt: string;
  /** Extra class on the stage. Sticky demos need one without `overflow: hidden`. */
  stageClassName?: string;
  Demo: ComponentType;
}
