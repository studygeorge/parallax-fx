import {
  Fragment,
  createElement,
  useEffect,
  useRef,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

export type SplitBy = 'word' | 'char';

export type TextRevealTag = 'span' | 'p' | 'div' | 'h1' | 'h2' | 'h3' | 'h4';

export interface TextRevealProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  /** The text to animate. Passed as a string so it can be split safely. */
  text: string;
  /** Animate whole words or single letters. */
  by?: SplitBy;
  /** Which element to render. Use a heading tag when the text is a heading. */
  as?: TextRevealTag;
  /** Gap between neighbouring pieces, in milliseconds. */
  stagger?: number;
  /** Length of one piece's animation, in milliseconds. */
  duration?: number;
  /** Wait before the first piece starts, in milliseconds. */
  delay?: number;
  easing?: string;
  /** How far each piece travels up into place, in pixels. */
  shift?: number;
  /** Blur the pieces start at, in pixels. Costs a filter, so it is off by default. */
  blur?: number;
  /** How much of the text has to be visible before it fires, 0 to 1. */
  threshold?: number;
  /** Play once, or replay every time it comes back into view. */
  once?: boolean;
  disabled?: boolean;
}

/**
 * Reveal a line of text piece by piece as it scrolls into view.
 *
 * Splitting text is the part everyone gets wrong for screen readers: once the
 * words are in separate elements, assistive tech reads them as separate
 * fragments. So the wrapper carries the whole string in `aria-label` and every
 * piece is hidden from the accessibility tree. What is read out loud is exactly
 * what you passed in.
 *
 * Runs on the Web Animations API, so it never touches the shared frame loop.
 *
 * ```tsx
 * <TextReveal as="h2" by="word" text="Built for people who read the source" />
 * ```
 */
export function TextReveal({
  text,
  by = 'word',
  as = 'p',
  stagger,
  duration = 700,
  delay = 0,
  easing = 'cubic-bezier(0.22, 1, 0.36, 1)',
  shift = 22,
  blur = 0,
  threshold = 0.2,
  once = true,
  disabled = false,
  style,
  ...rest
}: TextRevealProps) {
  const rootRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const off = reduced || disabled;

  const step = stagger ?? (by === 'char' ? 18 : 40);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || off) return;

    const units = Array.from(root.querySelectorAll<HTMLElement>('[data-pfx-unit]'));
    if (units.length === 0) return;

    if (typeof IntersectionObserver === 'undefined') return;

    const fromTransform = `translateY(${shift}px)`;
    const from: Keyframe = { opacity: 0, transform: fromTransform };
    const to: Keyframe = { opacity: 1, transform: 'translateY(0px)' };
    if (blur > 0) {
      from.filter = `blur(${blur}px)`;
      to.filter = 'blur(0px)';
    }

    const reset = () => {
      units.forEach((unit) => {
        unit.getAnimations().forEach((animation) => animation.cancel());
        unit.style.opacity = '0';
        unit.style.transform = fromTransform;
        if (blur > 0) unit.style.filter = `blur(${blur}px)`;
      });
    };

    // `fill: backwards` holds the start frame through the stagger delay, and the
    // end frame is the element's natural state, so nothing has to be held after.
    const play = () => {
      units.forEach((unit, index) => {
        unit.style.opacity = '';
        unit.style.transform = '';
        unit.style.filter = '';
        unit.animate([from, to], {
          duration,
          delay: delay + index * step,
          easing,
          fill: 'backwards',
        });
      });
    };

    reset();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            play();
            if (once) observer.disconnect();
          } else if (!once) {
            reset();
          }
        }
      },
      { threshold },
    );

    observer.observe(root);
    return () => observer.disconnect();
  }, [off, text, by, step, duration, delay, easing, shift, blur, threshold, once]);

  const pieces: ReactNode[] = [];
  // Splitting on a captured group keeps the whitespace, so the original spacing
  // survives without a single non breaking space hack.
  text.split(/(\s+)/).forEach((token, index) => {
    if (token === '') return;
    if (/^\s+$/.test(token)) {
      pieces.push(<Fragment key={index}>{token}</Fragment>);
      return;
    }
    if (by === 'word') {
      pieces.push(
        <span key={index} data-pfx-unit="" style={UNIT}>
          {token}
        </span>,
      );
      return;
    }
    pieces.push(
      // The word stays one inline block so a reveal never breaks it mid line.
      <span key={index} style={{ display: 'inline-block' }}>
        {Array.from(token).map((letter, position) => (
          <span key={position} data-pfx-unit="" style={UNIT}>
            {letter}
          </span>
        ))}
      </span>,
    );
  });

  return createElement(
    as,
    {
      ...rest,
      ref: rootRef,
      'aria-label': text,
      style: { display: 'inline-block', whiteSpace: 'pre-wrap', ...style },
    },
    <span aria-hidden="true">{pieces}</span>,
  );
}

const UNIT = { display: 'inline-block', willChange: 'transform, opacity' } as const;
