# Contributing

Thanks for looking. Issues and pull requests are both welcome, and I read everything.

## Getting set up

```bash
npm install
npm run dev
```

That starts the demo site on `localhost:5173`. The site imports the library straight from `packages/parallax-fx/src`, so editing an effect hot reloads the demo immediately and you do not need a build step in the loop.

Before opening a pull request:

```bash
npm run typecheck
npm test
npm run build
```

CI runs the same four commands plus a site build.

## Where things live

```
packages/parallax-fx/src/core        the frame loop, pointer store, rect cache, maths
packages/parallax-fx/src/hooks       the hooks
packages/parallax-fx/src/components  the effects
apps/site                            the demo site
```

If you are adding an effect, `components/Magnetic.tsx` is the shortest one to read first. `components/ParallaxScene.tsx` is the one to read if your effect needs to drive several elements from a single frame task.

## Things worth knowing before you change the core

**Frame tasks must report whether they are still moving.** Return `true` while a value is still settling and `false` or nothing once it has. If you forget, your effect will animate for ten frames and then freeze when the loop parks. If you always return `true`, the page never goes idle and you have quietly taken the battery saving away from everybody else.

**Wake the loop after anything that can change a target.** A new pointer position, a scroll, a resize, an element entering the viewport. If you add a new input, call `wake()` from it.

**Never call `getBoundingClientRect` directly inside a frame task.** Go through `createRectTracker`, which caches the measurement and only re-reads it after something that could have moved the element. This is the single biggest reason the library exists.

**Use `damp` rather than a plain lerp.** A raw `current += (target - current) * factor` runs at a different speed on every refresh rate.

**Do not put animation values in React state.** Write them to a ref or straight to the DOM. A `setState` per frame is a re-render per frame.

**Keep it dependency free and stylesheet free.** Styles go inline on the element the effect owns. Anything a consumer might want to restyle should be exposed as a CSS custom property instead.

## Adding an effect

An effect needs, roughly in this order:

1. The component in `src/components`, with prop docs on the interface. Those comments are the API reference, so write them for somebody who has never seen the library.
2. An export from `src/index.ts`, both the component and its props type.
3. A block in `apps/site/src/effects/pointer.tsx` or `scroll.tsx`, with a live demo, the code snippet, and the prompt.
4. A row in the table in both READMEs.

Respect `useReducedMotion` and `useInViewFlag` the way the existing effects do. An effect that ignores `prefers-reduced-motion` will not be merged.

## Tests

The core has real tests, the components do not yet. If you touch `core/`, please add or update a test. If you want to write component tests, I would be glad to have them.

## Style

There is no linter set up, so just match what is already there. Two spaces, single quotes, semicolons, named exports.

For comments: explain why, not what. A comment saying the code caches the rect is noise, a comment saying why measuring inside the frame causes a forced layout is worth keeping.

## Reporting a bug

Tell me the browser, whether it happens with reduced motion on, and if you can, a small reproduction. A description of what the motion feels like is genuinely useful too, since half the bugs in a library like this are about feel rather than about something being broken.
