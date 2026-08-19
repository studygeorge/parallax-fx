# Working in this repo

Notes for anyone, human or assistant, changing code here. Short version: the whole
point of the library is that it costs almost nothing to run, so most of the rules
below are about not quietly giving that away.

## Layout

```
packages/parallax-fx/src/core        the frame loop, pointer store, rect cache, math
packages/parallax-fx/src/hooks       the hooks, and the two flags every effect uses
packages/parallax-fx/src/components  the fifteen effects
apps/site                            the demo site, one section per effect
registry.json                        the shadcn registry manifest
scripts/build-registry.mjs           turns that manifest into apps/site/public/r
```

## Commands

```bash
npm install
npm run dev            # demo site on localhost:5173
npm test               # core tests, vitest and jsdom
npm run typecheck
npm run build          # the library
npm run build:registry # the shadcn registry json
npm run build:site     # library, registry, then the site
```

## Rules that are not negotiable

**No runtime dependencies.** React and react-dom are peers. Nothing else goes in.

**No stylesheet to import.** Every component styles itself inline and scopes what
it writes to the element it owns. If an effect needs a keyframe, it uses the Web
Animations API rather than injecting CSS.

**One loop.** Never call `requestAnimationFrame` in a component. Register through
`onFrame` from `core/engine`. Return `true` from the callback while you are still
moving so the loop can park when the page settles, and call `wake()` from anything
that can change a target.

**One rect read per effect per frame.** Use `createRectTracker`, which caches the
rect and re-measures only after a scroll, a resize or a `ResizeObserver` hit.
Calling `getBoundingClientRect` inside a frame task forces a synchronous layout.

**Frame rate independence.** Use `damp(current, target, factor, dt)` from
`core/math`. A raw `current += (target - current) * 0.1` runs twice as fast on a
120Hz screen and that is exactly the bug this library exists to avoid.

**Reduced motion is a real check.** Under `prefers-reduced-motion` the listeners
are not attached at all and the markup renders in its resting state. Do not settle
for a shorter duration.

**Server rendering.** Nothing touches `window` at module scope. Layout effects fall
back to plain effects on the server. Nothing random in the first render, which is
why the Ken Burns pan directions come from a fixed list.

## Things that have already bitten us

`position: sticky` stops working if any ancestor is a scroll container. A stray
`overflow: hidden` on the body is enough. Use `overflow: clip` when you only want
to stop sideways scrolling.

`offsetTop` on a stuck element reports where it is stuck, not the row it occupies
in the flow. `CardStack` switches the sticking off for the one read that finds the
resting positions.

A frame task that throws used to take the whole page down, because the frame id was
never cleared and `wake` believed the loop was still running. The loop now drops the
bad task, but that is a safety net and not a licence to throw.

`requestAnimationFrame` does not fire in a hidden tab, so any headless check that
scrolls the page and expects motion has to run in a visible window.

## The registry

`registry.json` lists the items. The build script reads the real library source,
rewrites the relative imports into `@/lib/parallax-fx/...` aliases, and writes one
JSON file per item plus an `llms.txt` catalog. There is one copy of every effect and
it is the one in `packages`. Do not hand write anything under `apps/site/public/r`.

## Prose

Comments and docs explain why, not what. Write plainly, first person where it fits,
and no dashes. The README is meant to sound like an engineer telling you what broke
and what they did about it.
