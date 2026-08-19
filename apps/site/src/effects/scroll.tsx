import { CurtainReveal, KenBurns, ScrollParallax } from 'parallax-fx';
import { TALL, WIDE, tall } from '../lib/images';
import type { Effect } from '../lib/types';

function ScrollDemo() {
  return (
    <div className="demo-pad scroll-strip">
      <div className="scroll-strip__row">
        <ScrollParallax speed={-0.16} className="photo-card">
          <img src={tall('1015')} alt="" />
        </ScrollParallax>
        <ScrollParallax speed={0.06} className="photo-card">
          <img src={tall('1036')} alt="" />
        </ScrollParallax>
        <ScrollParallax speed={0.24} className="photo-card">
          <img src={tall('1043')} alt="" />
        </ScrollParallax>
      </div>
      <p className="demo-note">speed -0.16 / 0.06 / 0.24 — scroll the page</p>
    </div>
  );
}

function KenBurnsDemo() {
  return (
    <div className="demo-pad">
      <KenBurns
        images={WIDE.slice(0, 5)}
        ratio="16 / 8"
        interval={4200}
        fade={1200}
        zoom={1.18}
        style={{ borderRadius: 14, border: '1px solid var(--line-strong)' }}
      />
    </div>
  );
}

function CurtainDemo() {
  return (
    <div className="demo-pad">
      <div className="card-grid">
        {TALL.slice(0, 4).map((src, index) => (
          <CurtainReveal
            key={src}
            delay={index * 110}
            direction="up"
            once={false}
            className="photo-card"
          >
            <img src={src} alt="" />
          </CurtainReveal>
        ))}
      </div>
      <p className="demo-note">replays every time it comes back into view</p>
    </div>
  );
}

export const scrollEffects: Effect[] = [
  {
    id: 'scroll-parallax',
    title: 'Scroll speeds',
    badge: 'scroll',
    tagline:
      'Offsets are measured from the distance to the middle of the viewport, so a layer sits exactly where you placed it when it is centred and drifts symmetrically on the way in and on the way out.',
    Demo: ScrollDemo,
    code: `import { ScrollParallax } from 'parallax-fx';

<div className="row">
  <ScrollParallax speed={-0.16}><img src="/a.jpg" alt="" /></ScrollParallax>
  <ScrollParallax speed={0.06}><img src="/b.jpg" alt="" /></ScrollParallax>
  <ScrollParallax speed={0.24}><img src="/c.jpg" alt="" /></ScrollParallax>
</div>`,
    prompt:
      'Give these columns different scroll speeds so the block reads as layered. For each element work out the distance from its centre to the centre of the viewport, multiply by a speed between -0.2 and 0.25, and use that as a vertical offset. Ease the current offset towards that target with a damping of about 0.085 corrected for the frame delta, then write it with translate3d. Cache the bounding rect and only re-measure after a scroll or resize, run everything on one shared rAF loop, and skip elements that are off screen.',
  },
  {
    id: 'ken-burns',
    title: 'Ken Burns slideshow',
    badge: 'timer',
    tagline:
      'The pan direction rotates through a fixed list so two neighbouring photos never travel the same way, which is what makes the sequence read as motion rather than a stack of zooms.',
    Demo: KenBurnsDemo,
    code: `import { KenBurns } from 'parallax-fx';

<KenBurns
  images={photos}
  ratio="16 / 8"
  interval={4200}
  fade={1200}
  zoom={1.18}
/>`,
    prompt:
      'Build a Ken Burns slideshow. Stack the photos absolutely inside a frame with overflow hidden, crossfade between them with an opacity transition of about 1.2s, and animate the active one from scale 1 to about 1.18 while drifting it a few percent sideways. Pick the drift direction from a fixed rotating list rather than at random, so neighbouring photos never move the same way and the first frame is stable across a reload. Pause the timer while the block is outside the viewport, and show a still photo when prefers-reduced-motion is set.',
  },
  {
    id: 'curtain-reveal',
    title: 'Curtain reveal',
    badge: 'scroll',
    tagline:
      'The mask and the content move in opposite directions. That counter movement is the whole difference between this and a plain fade.',
    Demo: CurtainDemo,
    code: `import { CurtainReveal } from 'parallax-fx';

{photos.map((src, i) => (
  <CurtainReveal key={src} delay={i * 110} direction="up">
    <img src={src} alt="" />
  </CurtainReveal>
))}`,
    prompt:
      'Reveal these images with a moving mask as they enter the viewport. Animate the wrapper clip-path from inset(100% 0 0 0) to inset(0 0 0 0) over about 900ms with a cubic-bezier(0.22, 1, 0.36, 1) ease, and at the same time move the inner content the opposite way, from a slight offset and a scale of 1.12 back to its resting position. Trigger it with an IntersectionObserver at a threshold of 0.25, stagger a grid by multiplying the index by roughly 110ms, and render everything in its final state under prefers-reduced-motion.',
  },
];
