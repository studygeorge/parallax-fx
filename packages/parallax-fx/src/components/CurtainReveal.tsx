import { useEffect, useRef, type HTMLAttributes, type ReactNode } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

export type RevealDirection = 'up' | 'down' | 'left' | 'right';

export interface CurtainRevealProps extends HTMLAttributes<HTMLDivElement> {
  /** Which way the reveal travels. */
  direction?: RevealDirection;
  /** Length of the reveal in milliseconds. */
  duration?: number;
  /** Wait before starting, in milliseconds. Stagger a grid by multiplying the index. */
  delay?: number;
  /** Any CSS easing. The default is a soft overshoot free ease out. */
  easing?: string;
  /** How much of the element has to be visible before it fires, 0 to 1. */
  threshold?: number;
  /** Scale the content starts at, so the photo settles as the curtain opens. */
  zoomFrom?: number;
  /** Play once, or replay every time the element comes back. */
  once?: boolean;
  disabled?: boolean;
  children?: ReactNode;
}

const HIDDEN: Record<RevealDirection, string> = {
  up: 'inset(100% 0% 0% 0%)',
  down: 'inset(0% 0% 100% 0%)',
  left: 'inset(0% 0% 0% 100%)',
  right: 'inset(0% 100% 0% 0%)',
};

const SHIFT: Record<RevealDirection, [number, number]> = {
  up: [0, 8],
  down: [0, -8],
  left: [8, 0],
  right: [-8, 0],
};

/**
 * Uncover an element with a moving mask when it enters the viewport.
 *
 * The mask and the content move in opposite directions, which is the small
 * detail that separates this from a plain fade. The whole thing runs on the Web
 * Animations API, so it does not touch the shared frame loop at all.
 *
 * ```tsx
 * {photos.map((src, i) => (
 *   <CurtainReveal key={src} delay={i * 90}>
 *     <img src={src} alt="" />
 *   </CurtainReveal>
 * ))}
 * ```
 */
export function CurtainReveal({
  direction = 'up',
  duration = 900,
  delay = 0,
  easing = 'cubic-bezier(0.22, 1, 0.36, 1)',
  threshold = 0.25,
  zoomFrom = 1.12,
  once = true,
  disabled = false,
  children,
  style,
  ...rest
}: CurtainRevealProps) {
  const maskRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const off = reduced || disabled;

  useEffect(() => {
    const mask = maskRef.current;
    const content = contentRef.current;
    if (!mask || !content) return;

    if (off) {
      mask.style.clipPath = 'none';
      content.style.transform = 'none';
      return;
    }

    if (typeof IntersectionObserver === 'undefined') {
      mask.style.clipPath = 'none';
      return;
    }

    const [shiftX, shiftY] = SHIFT[direction];
    const options: KeyframeAnimationOptions = {
      duration,
      delay,
      easing,
      fill: 'forwards',
    };

    const play = () => {
      mask.animate([{ clipPath: HIDDEN[direction] }, { clipPath: 'inset(0% 0% 0% 0%)' }], options);
      content.animate(
        [
          { transform: `translate(${shiftX}%, ${shiftY}%) scale(${zoomFrom})` },
          { transform: 'translate(0%, 0%) scale(1)' },
        ],
        options,
      );
    };

    const reset = () => {
      mask.getAnimations().forEach((animation) => animation.cancel());
      content.getAnimations().forEach((animation) => animation.cancel());
      mask.style.clipPath = HIDDEN[direction];
      content.style.transform = `translate(${shiftX}%, ${shiftY}%) scale(${zoomFrom})`;
    };

    reset();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            mask.style.clipPath = '';
            content.style.transform = '';
            play();
            if (once) observer.disconnect();
          } else if (!once) {
            reset();
          }
        }
      },
      { threshold },
    );

    observer.observe(mask);
    return () => observer.disconnect();
  }, [off, direction, duration, delay, easing, threshold, zoomFrom, once]);

  return (
    <div ref={maskRef} style={{ overflow: 'hidden', ...style }} {...rest}>
      <div ref={contentRef} style={{ willChange: 'transform' }}>
        {children}
      </div>
    </div>
  );
}
