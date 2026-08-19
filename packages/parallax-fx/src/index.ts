export { ParallaxScene, ParallaxLayer } from './components/ParallaxScene';
export type { ParallaxSceneProps, ParallaxLayerProps } from './components/ParallaxScene';

export { Tilt3D } from './components/Tilt3D';
export type { Tilt3DProps } from './components/Tilt3D';

export { Magnetic } from './components/Magnetic';
export type { MagneticProps } from './components/Magnetic';

export { Spotlight } from './components/Spotlight';
export type { SpotlightProps } from './components/Spotlight';

export { ImageTrail } from './components/ImageTrail';
export type { ImageTrailProps } from './components/ImageTrail';

export { ParallaxWindow } from './components/ParallaxWindow';
export type { ParallaxWindowProps } from './components/ParallaxWindow';

export { ScrollParallax } from './components/ScrollParallax';
export type { ScrollParallaxProps } from './components/ScrollParallax';

export { KenBurns } from './components/KenBurns';
export type { KenBurnsProps } from './components/KenBurns';

export { CurtainReveal } from './components/CurtainReveal';
export type { CurtainRevealProps, RevealDirection } from './components/CurtainReveal';

export { StickyScrub } from './components/StickyScrub';
export type { StickyScrubProps } from './components/StickyScrub';

export { TextReveal } from './components/TextReveal';
export type { TextRevealProps, SplitBy, TextRevealTag } from './components/TextReveal';

export { CardStack } from './components/CardStack';
export type { CardStackProps } from './components/CardStack';

export { ScrollProgress } from './components/ScrollProgress';
export type { ScrollProgressProps } from './components/ScrollProgress';

export { Marquee } from './components/Marquee';
export type { MarqueeProps, MarqueeDirection } from './components/Marquee';

export { Cursor } from './components/Cursor';
export type { CursorProps } from './components/Cursor';

export { useMouseParallax } from './hooks/useMouseParallax';
export type { MouseParallaxOptions } from './hooks/useMouseParallax';

export { useScrollParallax, useScrollProgress } from './hooks/useScrollParallax';
export type { ScrollParallaxOptions } from './hooks/useScrollParallax';

export { usePointer, usePointerState } from './hooks/usePointer';
export type { UsePointerOptions } from './hooks/usePointer';

export { useReducedMotion } from './hooks/useReducedMotion';
export { useInViewFlag } from './hooks/useInView';
export type { UseInViewFlagOptions } from './hooks/useInView';

export { onFrame, wake, frameTaskCount, isLoopRunning } from './core/engine';
export type { FrameTask } from './core/engine';

export type { ParallaxRef, ValueRef } from './core/types';

export {
  acquirePointer,
  acquireDeviceOrientation,
  getPointer,
  subscribePointer,
  requestDeviceOrientationPermission,
} from './core/pointer';
export type { PointerState } from './core/pointer';

export { clamp, damp, lerp, mapRange } from './core/math';
