import { useState } from 'react';
import { CardStack, Cursor, Marquee, ScrollProgress, StickyScrub, TextReveal } from 'parallax-fx';
import { TALL, tall, wide } from '../lib/images';
import type { Effect } from '../lib/types';

function StickyDemo() {
  return (
    <StickyScrub length={1.4} top={72}>
      <div className="scrub">
        <div className="scrub__inner">
          <div className="scrub__frame">
            <img src={wide('1029')} alt="" />
          </div>
          <div className="scrub__meter">
            <span />
          </div>
          <p className="scrub__label">everything here is driven by one custom property</p>
        </div>
      </div>
    </StickyScrub>
  );
}

const STACK = [
  {
    id: '1019',
    title: 'The loop parks itself',
    body: 'After ten frames with nothing left to settle the loop stops, and any input that can change a target wakes it again.',
  },
  {
    id: '1036',
    title: 'Rects are cached',
    body: 'Measuring inside a frame task forces a synchronous layout, so the rect is read once and only re-read after a scroll or a resize.',
  },
  {
    id: '1039',
    title: 'Off screen means off',
    body: 'An IntersectionObserver flips a ref, the frame task reads it and returns early, and nothing re-renders while you scroll past.',
  },
  {
    id: '1043',
    title: 'Reduced motion is honoured',
    body: 'The listeners are never attached in the first place, and the markup renders in its resting state.',
  },
];

function StackDemo() {
  return (
    <div className="stack-demo">
      <CardStack top={96} step={14} gap={110} shrink={0.04} dim={0.1}>
        {STACK.map((card) => (
          <article key={card.id} className="stack-demo__card">
            <img src={tall(card.id)} alt="" />
            <div>
              <h3>{card.title}</h3>
              <p>{card.body}</p>
            </div>
          </article>
        ))}
      </CardStack>
    </div>
  );
}

function TextDemo() {
  return (
    <div className="demo-pad reveal-demo">
      <TextReveal
        as="h3"
        by="word"
        text="Split the words, keep the sentence"
        stagger={55}
        shift={26}
      />
      <TextReveal
        as="p"
        by="char"
        text="and the screen reader still hears one line"
        delay={420}
        stagger={14}
        shift={12}
        blur={4}
        once={false}
      />
      <p className="demo-note">the second line replays every time it comes back</p>
    </div>
  );
}

function ProgressDemo() {
  return (
    <div className="demo-pad">
      <ScrollProgress
        position="static"
        height={5}
        color="linear-gradient(90deg, var(--accent), var(--accent-warm))"
        style={{ borderRadius: 999, overflow: 'hidden', background: 'rgba(255,255,255,0.07)' }}
      />
      <p className="demo-note">page progress, drawn here instead of pinned to the top</p>
    </div>
  );
}

function MarqueeDemo() {
  return (
    <div className="marquee-demo">
      <Marquee speed={38} gap={18} fade={110} pauseOnHover>
        {TALL.map((src) => (
          <img key={src} src={src} alt="" />
        ))}
      </Marquee>
      <Marquee speed={26} gap={18} fade={110} direction="right" style={{ marginTop: 18 }}>
        {[...TALL].reverse().map((src) => (
          <img key={src} src={src} alt="" />
        ))}
      </Marquee>
      <p className="demo-note">hover the top row to hold it still</p>
    </div>
  );
}

function CursorDemo() {
  const [on, setOn] = useState(false);

  return (
    <div className="demo-pad cursor-demo">
      <button className="btn" onClick={() => setOn((value) => !value)}>
        {on ? 'Give me the normal cursor back' : 'Take over my cursor'}
      </button>
      <p>
        It grows over anything matching the selector you pass, and it never mounts on a device
        without a fine pointer, so there is nothing to clean up on phones.
      </p>
      {on && <Cursor hoverSelector="a, button, .photo-card" />}
    </div>
  );
}

export const sectionEffects: Effect[] = [
  {
    id: 'sticky-scrub',
    title: 'Sticky scrub',
    badge: 'scroll',
    stageClassName: 'effect__stage--flow',
    tagline:
      'The pinning is plain position sticky, so the browser holds the panel on the compositor and it cannot drift. The only thing measured per frame is the outer container.',
    Demo: StickyDemo,
    code: `import { StickyScrub } from 'parallax-fx';

<StickyScrub length={1.4} top={72}>
  <figure style={{ transform: 'scale(calc(0.82 + var(--pfx-progress) * 0.18))' }}>
    <img src="/photo.jpg" alt="" />
  </figure>
</StickyScrub>`,
    prompt:
      'Pin a section while the page scrolls past it and give me its progress from 0 to 1. Wrap the content in an outer element that is a couple of viewport heights tall and an inner panel with position sticky and top 0, so the browser does the pinning. On each frame read only the outer element bounding rect, work out progress as the distance the container top has travelled past the pin line divided by the container height minus the panel height, clamp it to 0 and 1, and write it into a --pfx-progress custom property on the panel so the rest can be done in CSS. Cache the rect and re-read it only after a scroll or a resize, and skip the work entirely while the section is outside the viewport.',
  },
  {
    id: 'text-reveal',
    title: 'Text reveal',
    badge: 'scroll',
    tagline:
      'Splitting text usually wrecks screen readers, because once the words are separate elements they get read as separate fragments. The wrapper keeps the whole string in aria-label and every piece is hidden from the accessibility tree.',
    Demo: TextDemo,
    code: `import { TextReveal } from 'parallax-fx';

<TextReveal as="h2" by="word" text="Split the words, keep the sentence" />
<TextReveal as="p" by="char" blur={4} text="one line to a screen reader" />`,
    prompt:
      'Reveal a line of text piece by piece when it scrolls into view. Split the string on a captured whitespace group so the original spacing survives, wrap each word, or each letter inside each word, in an inline block span, and keep every word as one block so a reveal never breaks it mid line. Animate each piece from opacity 0 and a small upward offset with the Web Animations API, delaying piece number n by n times about 40ms for words or 18ms for letters, and use fill backwards so the start frame is held through the delay. For accessibility put the full original string in aria-label on the wrapper and mark the split pieces aria-hidden, otherwise assistive tech reads the text as loose fragments. Trigger with an IntersectionObserver and render the text plainly under prefers-reduced-motion.',
  },
  {
    id: 'card-stack',
    title: 'Card stack',
    badge: 'scroll',
    stageClassName: 'effect__stage--flow',
    tagline:
      'Each card shrinks by how many cards are sitting on top of it, counted as a fraction rather than a step, so a card that is halfway covered is halfway shrunk.',
    Demo: StackDemo,
    code: `import { CardStack } from 'parallax-fx';

<CardStack top={96} step={14} gap={110}>
  {posts.map((post) => (
    <article key={post.id}>{post.title}</article>
  ))}
</CardStack>`,
    prompt:
      'Build a stack of cards that pin one after another as the page scrolls. Give each card position sticky with a top offset that grows by about 14px per card, so the stack shows its edges, and a margin below it that sets the scroll distance between cards. To shrink the buried ones, measure only the container rect per frame and cache each card resting offsetTop, re-measuring just when the container height changes. For each card work out how far the next card has travelled from the bottom of the viewport to its own pin line as a value from 0 to 1, sum those arrivals for every card behind it to get a depth, cap the depth at about 3, then apply scale 1 minus depth times 0.045 with the transform origin at the top and a matching brightness filter.',
  },
  {
    id: 'scroll-progress',
    title: 'Scroll progress',
    badge: 'scroll',
    tagline:
      'It scales one element on the x axis instead of animating a width, so the browser never lays anything out again while you scroll.',
    Demo: ProgressDemo,
    code: `import { ScrollProgress } from 'parallax-fx';

<ScrollProgress color="linear-gradient(90deg, #6ee7ff, #ffb86b)" />

// or track one article instead of the page
<ScrollProgress target={articleRef} />`,
    prompt:
      'Add a bar that fills as the page scrolls. Render a fixed strip at the top holding a single child, and animate that child with transform scaleX and a left transform origin rather than changing its width, so nothing is laid out again per frame. Progress for the page is scrollY divided by scrollHeight minus innerHeight, clamped to 0 and 1. Support tracking a single element instead, where progress runs from its top edge reaching the top of the viewport to its bottom edge reaching the bottom. Ease the current value towards the target with damping corrected for the frame delta, but follow the scrollbar exactly under prefers-reduced-motion. Attach the scroll listener as passive.',
  },
  {
    id: 'marquee',
    title: 'Marquee',
    badge: 'timer',
    tagline:
      'No frame loop at all. One repeating Web Animations API animation on the track, which the browser runs on the compositor, so it costs the same whether the tab is busy or idle.',
    Demo: MarqueeDemo,
    code: `import { Marquee } from 'parallax-fx';

<Marquee speed={38} gap={18} fade={110} pauseOnHover>
  {logos.map((src) => <img key={src} src={src} alt="" />)}
</Marquee>`,
    prompt:
      'Build an endless ticker without a requestAnimationFrame loop. Put the items in a flex track inside a container with overflow hidden, measure one copy of the content, then render as many copies as it takes to cover the container plus one waiting off the edge. Animate the track with the Web Animations API from 0 to minus one copy width minus one gap, linear, repeating forever, so the seam is invisible and the whole thing runs on the compositor. Work the duration out from a pixels per second speed rather than hard coding it, re-measure with a ResizeObserver, support both axes and both directions, pause and resume the animation on hover, and fade the two ends with a mask image. Mark every copy after the first aria-hidden so the content is not read out twice, and render a single static copy under prefers-reduced-motion.',
  },
  {
    id: 'cursor',
    title: 'Custom cursor',
    badge: 'pointer',
    tagline:
      'Most custom cursors start their own animation loop, so a page with a cursor and a parallax scene ends up with two loops fighting over the same frame. This one is just another task on the shared loop.',
    Demo: CursorDemo,
    code: `import { Cursor } from 'parallax-fx';

<Cursor hoverSelector="a, button, [data-cursor]" />`,
    prompt:
      'Add a custom cursor made of a ring that trails behind the pointer and a dot that sits exactly on it. Register a single task on whatever shared animation loop the app already has instead of starting a new requestAnimationFrame, ease the ring position with damping corrected for the frame delta, and move the dot with no easing at all. Detect hovering over interactive elements with one delegated pointerover listener on the document that calls closest with a selector, and grow the ring by about 1.9 when it matches. Render into a portal on document.body with position fixed, pointer events none and mix blend mode difference so it reads on any background. Refuse to mount unless a pointer fine media query matches, hide the native cursor while mounted and restore it on unmount, and do nothing under prefers-reduced-motion.',
  },
];
