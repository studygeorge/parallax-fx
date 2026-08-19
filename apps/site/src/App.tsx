import { Magnetic, ParallaxLayer, ParallaxScene, ScrollProgress } from 'parallax-fx';
import { CopyPanel } from './components/CopyPanel';
import { effects } from './effects';
import { tall, wide } from './lib/images';

const REPO = 'https://github.com/studygeorge/parallax-fx';

function Hero() {
  return (
    <header className="hero">
      <ParallaxScene strength={54} damping={0.06} origin="viewport" style={{ position: 'static' }}>
        <ParallaxLayer depth={0.22} className="hero__bg">
          <img src={wide('1015')} alt="" />
        </ParallaxLayer>
        <div className="hero__veil" />

        <ParallaxLayer depth={1.05} rotate={4} className="hero__card hero__card--a">
          <img src={tall('1019')} alt="" />
        </ParallaxLayer>
        <ParallaxLayer depth={1.45} rotate={-5} className="hero__card hero__card--b">
          <img src={tall('1039')} alt="" />
        </ParallaxLayer>
        <ParallaxLayer depth={0.8} rotate={-3} className="hero__card hero__card--c">
          <img src={tall('1036')} alt="" />
        </ParallaxLayer>
        <ParallaxLayer depth={1.7} rotate={6} className="hero__card hero__card--d">
          <img src={tall('1043')} alt="" />
        </ParallaxLayer>

        <ParallaxLayer depth={0.4} className="hero__inner">
          <div className="shell">
            <h1>
              parallax<em>-fx</em>
            </h1>
            <p className="hero__lead">
              Fifteen pointer and scroll effects for React that share a single animation loop. No
              dependencies, no stylesheet to import, and every one of them steps aside when the
              visitor asks for less motion.
            </p>
            <div className="hero__cta">
              <Magnetic radius={140} strength={0.35} contentStrength={0.12}>
                <a className="btn btn--primary" href="#effects">
                  See the effects
                </a>
              </Magnetic>
              <Magnetic radius={140} strength={0.35} contentStrength={0.12}>
                <a className="btn" href={REPO}>
                  Source on GitHub
                </a>
              </Magnetic>
            </div>
          </div>
        </ParallaxLayer>
      </ParallaxScene>
      <p className="hero__hint">move the pointer</p>
    </header>
  );
}

const FACTS = [
  {
    title: 'One loop for the whole page',
    body: 'Every effect registers on the same requestAnimationFrame chain. Forty elements still means one loop, and it stops itself when the last one unmounts.',
  },
  {
    title: 'Frame rate independent',
    body: 'The damping is corrected for the frame delta, so the motion feels the same on a 60Hz laptop and a 165Hz monitor instead of twice as fast on one of them.',
  },
  {
    title: 'No layout thrashing',
    body: 'Bounding rects are cached and only re-measured after a scroll or a resize, and off screen elements drop out of the loop through an IntersectionObserver.',
  },
  {
    title: 'Reduced motion is real',
    body: 'Not a token check. Under prefers-reduced-motion the listeners are never attached and the markup renders in its resting state.',
  },
  {
    title: 'Nothing to import but the component',
    body: 'No stylesheet, no provider, no context to wire up at the root. Styles are inline and scoped to the element the effect owns.',
  },
  {
    title: 'Server rendering is fine',
    body: 'Nothing touches window at module scope, layout effects fall back to effects on the server, and the first client render matches the markup.',
  },
];

function Intro() {
  return (
    <section className="band">
      <div className="shell">
        <div className="band__head">
          <p className="eyebrow">why another one</p>
          <h2>Most parallax libraries are fine until you use four of them</h2>
          <p className="band__lead">
            I kept rewriting the same forty lines on every project, and every time a page got busy
            the effects started fighting each other for frames. So I put the loop, the pointer, and
            the rect measuring in one place and built the effects on top of it. This is that.
          </p>
        </div>
        <div className="facts">
          {FACTS.map((fact) => (
            <div key={fact.title} className="facts__item">
              <h3>{fact.title}</h3>
              <p>{fact.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Install() {
  return (
    <section className="band" id="install">
      <div className="shell">
        <div className="band__head">
          <p className="eyebrow">install</p>
          <h2>Two lines to the first effect</h2>
        </div>
        <div className="effect__panels">
          <CopyPanel label="terminal" value="npm i parallax-fx">
            <pre>npm i parallax-fx</pre>
          </CopyPanel>
          <CopyPanel
            label="App.tsx"
            value={`import { Tilt3D } from 'parallax-fx';

<Tilt3D max={14} glare>
  <img src="/photo.jpg" alt="" />
</Tilt3D>`}
          >
            <pre>{`import { Tilt3D } from 'parallax-fx';

<Tilt3D max={14} glare>
  <img src="/photo.jpg" alt="" />
</Tilt3D>`}</pre>
          </CopyPanel>
        </div>
      </div>
    </section>
  );
}

function EffectBlock({ effect }: { effect: (typeof effects)[number] }) {
  const { id, title, badge, tagline, code, prompt, stageClassName, Demo } = effect;

  return (
    <section className="effect" id={id}>
      <div className="shell">
        <div className="effect__head">
          <div>
            <h2 className="effect__title">{title}</h2>
            <p className="effect__tagline">{tagline}</p>
          </div>
          <span className="effect__badge">{badge}</span>
        </div>

        <div className={stageClassName ? `effect__stage ${stageClassName}` : 'effect__stage'}>
          <Demo />
        </div>

        <div className="effect__panels">
          <CopyPanel label="code" value={code}>
            <pre>{code}</pre>
          </CopyPanel>
          <CopyPanel label="prompt for your AI assistant" value={prompt}>
            <p className="panel__prompt">{prompt}</p>
          </CopyPanel>
        </div>
      </div>
    </section>
  );
}

export default function App() {
  return (
    <>
      <nav className="topbar">
        <a className="topbar__logo" href="#top">
          parallax<span>-fx</span>
        </a>
        <div className="topbar__links">
          <a href="#effects">effects</a>
          <a href="#install">install</a>
          <a href={REPO}>github</a>
        </div>
      </nav>

      <ScrollProgress color="linear-gradient(90deg, var(--accent), var(--accent-warm))" />

      <main id="top">
        <Hero />
        <Intro />
        <Install />

        <section className="band" id="effects" style={{ paddingBottom: 0 }}>
          <div className="shell">
            <div className="band__head">
              <p className="eyebrow">the set</p>
              <h2>Fifteen effects, each with the prompt that builds it</h2>
              <p className="band__lead">
                Every block below is running live on this page. The code panel is what the demo
                actually uses, and the prompt panel is there if you would rather have an assistant
                write the thing into your own components than take the dependency.
              </p>
            </div>
          </div>
        </section>

        {effects.map((effect) => (
          <EffectBlock key={effect.id} effect={effect} />
        ))}
      </main>

      <footer className="footer">
        <div className="shell footer__row">
          <p>
            MIT licensed. Built by <a href="https://github.com/studygeorge">studygeorge</a>.
          </p>
          <p>
            Found a bug or a better damping curve? <a href={`${REPO}/issues`}>Open an issue</a>.
          </p>
        </div>
      </footer>
    </>
  );
}
