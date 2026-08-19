/**
 * A ref you attach to an element.
 *
 * Deliberately a plain structural type rather than `React.RefObject`. The React
 * 18 and React 19 typings disagree about whether `RefObject<T>` is nullable and
 * whether it is mutable, and a variance check makes one of them reject the
 * other. This shape satisfies the `ref` prop under both.
 */
export interface ParallaxRef<T> {
  current: T | null;
}

/** A live value updated in place, meant to be read inside a frame task. */
export interface ValueRef<T> {
  readonly current: T;
}
