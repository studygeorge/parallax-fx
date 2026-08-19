import {
  ImageTrail,
  Magnetic,
  ParallaxLayer,
  ParallaxScene,
  ParallaxWindow,
  Spotlight,
  Tilt3D,
  useMouseParallax,
} from 'parallax-fx';
import { TALL, tall, wide } from '../lib/images';
import type { Effect } from '../lib/types';

function SceneDemo() {
  return (
    <div className="demo-pad">
      <ParallaxScene className="stack-scene" strength={46} damping={0.075}>
        <ParallaxLayer depth={0.18} className="stack-scene__bg">
          <img src={wide('1029')} alt="A lake below a granite wall" />
        </ParallaxLayer>
        <ParallaxLayer depth={0.5} className="stack-scene__title">
          Depth from four numbers
        </ParallaxLayer>
        <ParallaxLayer
          depth={1.15}
          rotate={3}
          className="stack-scene__pill"
          style={{ left: '7%', top: '13%' }}
        >
          <img src={tall('1015')} alt="A fjord seen from a cliff" />
        </ParallaxLayer>
        <ParallaxLayer
          depth={1.7}
          rotate={-4}
          className="stack-scene__pill"
          style={{ right: '8%', bottom: '11%' }}
        >
          <img src={tall('1039')} alt="A forest by the water" />
        </ParallaxLayer>
      </ParallaxScene>
    </div>
  );
}

function HookDemo() {
  const back = useMouseParallax<HTMLDivElement>({ strength: 16 });
  const middle = useMouseParallax<HTMLDivElement>({ strength: 34, rotate: 3 });
  const front = useMouseParallax<HTMLDivElement>({ strength: 56, rotate: -4, scale: 0.04 });

  return (
    <div className="demo-pad">
      <div className="card-grid">
        <div ref={back} className="photo-card">
          <img src={tall('1018')} alt="" />
        </div>
        <div ref={middle} className="photo-card">
          <img src={tall('1036')} alt="" />
        </div>
        <div ref={front} className="photo-card">
          <img src={tall('1043')} alt="" />
        </div>
      </div>
      <p className="demo-note">strength 16 / 34 / 56</p>
    </div>
  );
}

function TiltDemo() {
  return (
    <div className="demo-pad">
      <div className="card-grid">
        {['1015', '1019', '1039'].map((id) => (
          <Tilt3D key={id} max={14} glare lift={18} className="photo-card" style={{ borderRadius: 14 }}>
            <img src={tall(id)} alt="" />
          </Tilt3D>
        ))}
      </div>
    </div>
  );
}

function MagneticDemo() {
  return (
    <div className="magnet-row">
      <Magnetic radius={150} strength={0.42} scale={1.06} contentStrength={0.12}>
        <button type="button" className="magnet-btn magnet-btn--solid">
          Book a call
        </button>
      </Magnetic>
      <Magnetic radius={130} strength={0.3}>
        <button type="button" className="magnet-btn">
          See the work
        </button>
      </Magnetic>
      <Magnetic radius={110} strength={0.55} contentStrength={0.2}>
        <button type="button" className="magnet-btn">
          Say hello
        </button>
      </Magnetic>
    </div>
  );
}

function SpotlightDemo() {
  return (
    <div className="demo-pad">
      <div className="card-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
        <Spotlight
          size={420}
          color="rgba(110, 231, 255, 0.55)"
          blendMode="soft-light"
          className="photo-card"
        >
          <img src={wide('1022')} alt="" style={{ aspectRatio: '4 / 3', objectFit: 'cover' }} />
        </Spotlight>
        <Spotlight
          size={340}
          color="rgba(255, 184, 107, 0.35)"
          blendMode="screen"
          className="photo-card"
          style={{ background: '#14161d', padding: 28, display: 'grid', alignContent: 'center' }}
        >
          <h3 style={{ fontSize: 24, marginBottom: 10 }}>Works on flat panels too</h3>
          <p style={{ color: 'var(--muted)', margin: 0 }}>
            The light is a static gradient driven by two custom properties, so it costs the same
            over a photo as it does over a plain card.
          </p>
        </Spotlight>
      </div>
    </div>
  );
}

function TrailDemo() {
  return (
    <ImageTrail images={TALL} size={190} spacing={78} duration={950} className="trail-stage">
      <div>
        <h3>Sweep across this block</h3>
        <p>New pictures appear every 78 pixels of pointer travel</p>
      </div>
    </ImageTrail>
  );
}

function WindowDemo() {
  return (
    <div className="demo-pad">
      <ParallaxWindow
        src={wide('1016')}
        alt="A valley at the end of a lake"
        ratio="16 / 9"
        zoom={1.24}
        strength={34}
        scrollStrength={70}
        mode="both"
        style={{ borderRadius: 14, border: '1px solid var(--line-strong)' }}
      />
      <p className="demo-note">pointer and scroll, clamped to the overflow</p>
    </div>
  );
}

export const pointerEffects: Effect[] = [
  {
    id: 'parallax-scene',
    title: 'Layered scene',
    badge: 'pointer',
    tagline:
      'Give each layer a depth and the scene finds its own perspective. One scene is one frame task, however many layers you put in it.',
    Demo: SceneDemo,
    code: `import { ParallaxScene, ParallaxLayer } from 'parallax-fx';

<ParallaxScene strength={46} damping={0.075} style={{ height: 420 }}>
  <ParallaxLayer depth={0.18} className="bg">
    <img src="/lake.jpg" alt="" />
  </ParallaxLayer>

  <ParallaxLayer depth={0.5} className="title">
    Depth from four numbers
  </ParallaxLayer>

  <ParallaxLayer depth={1.15} rotate={3} className="card">
    <img src="/fjord.jpg" alt="" />
  </ParallaxLayer>

  <ParallaxLayer depth={1.7} rotate={-4} className="card">
    <img src="/forest.jpg" alt="" />
  </ParallaxLayer>
</ParallaxScene>`,
    prompt:
      'Add a pointer parallax hero to this section. Put the background photo on a near layer depth of about 0.2, the headline around 0.5, and two floating photo cards at 1.1 and 1.7 so they lead the rest. Measure the pointer against the section box rather than the window, normalise it to -1..1, and ease each layer towards its target with a frame rate independent damp of about 0.075. Write the result with translate3d, add a small rotation to the cards, and skip the whole thing when prefers-reduced-motion is set.',
  },
  {
    id: 'use-mouse-parallax',
    title: 'One line per element',
    badge: 'hook',
    tagline:
      'When you do not need a whole scene, attach the hook to a single element and give it a strength in pixels.',
    Demo: HookDemo,
    code: `import { useMouseParallax } from 'parallax-fx';

function Cards() {
  const back = useMouseParallax<HTMLDivElement>({ strength: 16 });
  const middle = useMouseParallax<HTMLDivElement>({ strength: 34, rotate: 3 });
  const front = useMouseParallax<HTMLDivElement>({
    strength: 56,
    rotate: -4,
    scale: 0.04,
  });

  return (
    <div className="grid">
      <div ref={back}><img src="/a.jpg" alt="" /></div>
      <div ref={middle}><img src="/b.jpg" alt="" /></div>
      <div ref={front}><img src="/c.jpg" alt="" /></div>
    </div>
  );
}`,
    prompt:
      'Write a small React hook that makes any element drift after the mouse. It should take a strength in pixels, an optional rotation in degrees, and a damping factor. Normalise the cursor to -1..1 against the viewport, ease the current offset towards cursor times strength using a damping that is corrected for the frame delta, and write translate3d on the element. Share one requestAnimationFrame loop across every element that uses the hook, pause elements that are off screen with an IntersectionObserver, and return early when prefers-reduced-motion is set.',
  },
  {
    id: 'tilt-3d',
    title: 'Tilt with a glare',
    badge: 'pointer',
    tagline:
      'The card only reacts while the pointer is actually over it and eases back to flat on the way out, so a grid of them does not twitch at you from across the page.',
    Demo: TiltDemo,
    code: `import { Tilt3D } from 'parallax-fx';

{photos.map((src) => (
  <Tilt3D key={src} max={14} glare lift={18} className="card">
    <img src={src} alt="" />
  </Tilt3D>
))}`,
    prompt:
      'Make these cards tilt in 3D under the cursor. Use a perspective of about 900px on the wrapper and rotateX / rotateY on an inner element, capped at 14 degrees at the corners. Only tilt while the pointer is inside the card box, and ease back to flat when it leaves. Add a highlight layer on top: a radial gradient whose centre is set from two CSS custom properties, blended with soft-light, fading in on hover. Everything on one rAF loop, disabled under prefers-reduced-motion.',
  },
  {
    id: 'magnetic',
    title: 'Magnetic buttons',
    badge: 'pointer',
    tagline:
      'The pull fades with distance instead of snapping on at the radius edge, which is the difference between a button that feels alive and one that jolts.',
    Demo: MagneticDemo,
    code: `import { Magnetic } from 'parallax-fx';

<Magnetic radius={150} strength={0.42} scale={1.06} contentStrength={0.12}>
  <button className="cta">Book a call</button>
</Magnetic>

<Magnetic radius={130} strength={0.3}>
  <button className="ghost">See the work</button>
</Magnetic>`,
    prompt:
      'Make this button lean towards the cursor as it gets close. Measure the distance from the pointer to the centre of the button, and inside a radius of about 140px move the button by that offset times a strength of 0.4. Fade the pull linearly to zero at the edge of the radius rather than cutting it off, so there is no jolt when the cursor crosses the boundary. Ease towards the target every frame, move the label slightly further than the button itself for a layered feel, and turn it off under prefers-reduced-motion.',
  },
  {
    id: 'spotlight',
    title: 'Pointer spotlight',
    badge: 'pointer',
    tagline:
      'A soft light that follows the cursor across a card. The gradient is static CSS driven by custom properties, so the frame task only writes three numbers.',
    Demo: SpotlightDemo,
    code: `import { Spotlight } from 'parallax-fx';

<Spotlight size={420} color="rgba(110,231,255,0.55)" blendMode="soft-light">
  <img src="/valley.jpg" alt="" />
</Spotlight>

<Spotlight size={340} color="rgba(255,184,107,0.35)" blendMode="screen">
  <h3>Works on flat panels too</h3>
  <p>Same cost over a photo as over a plain card.</p>
</Spotlight>`,
    prompt:
      'Add a spotlight that follows the cursor over this card. Put an absolutely positioned overlay above the content with a radial gradient whose centre comes from two CSS custom properties, and update only those properties from a rAF loop rather than rewriting the background string. Blend it with soft-light, fade the opacity in when the pointer enters the box and out when it leaves, and start the light where the pointer already is so it does not swoop in from the corner on the first hover.',
  },
  {
    id: 'image-trail',
    title: 'Image trail',
    badge: 'pointer',
    tagline:
      'Pictures are spawned by distance travelled rather than by time, so the trail looks the same whether the visitor sweeps the mouse or creeps across.',
    Demo: TrailDemo,
    code: `import { ImageTrail } from 'parallax-fx';

<ImageTrail images={photos} size={190} spacing={78} duration={950}>
  <h3>Sweep across this block</h3>
</ImageTrail>`,
    prompt:
      'Build a cursor image trail for this section. Keep a fixed pool of about ten absolutely positioned pictures and cycle through them instead of creating elements. Accumulate the pointer distance travelled and drop the next picture every 78 pixels, not on a timer, so a fast sweep and a slow crawl leave the same spacing. Animate each one with the Web Animations API: fade in and scale up quickly, then fade out and shrink slightly over about 950ms with a soft ease out, and give each a small random tilt. No React state in the move handler.',
  },
  {
    id: 'parallax-window',
    title: 'Photo window',
    badge: 'pointer + scroll',
    tagline:
      'The photo is scaled past its frame and the leftover overflow is the entire travel budget, so no amount of scrubbing can pull a bare edge into view.',
    Demo: WindowDemo,
    code: `import { ParallaxWindow } from 'parallax-fx';

<ParallaxWindow
  src="/valley.jpg"
  ratio="16 / 9"
  zoom={1.24}
  strength={34}
  scrollStrength={70}
  mode="both"
/>`,
    prompt:
      'Make this photo drift inside its frame. Scale the image to about 1.24 inside a container with overflow hidden, then move it with both the cursor and the scroll position. Work out the travel budget from the overflow, which is the frame size times zoom minus one, halved, and clamp the offset to it so an edge can never enter the frame. Move the image against the cursor rather than with it, ease the result each frame, and stop updating while the element is outside the viewport.',
  },
];
