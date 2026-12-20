# 01 — Lag in the first section (the frosted folder)

Restore point: tag `before-lag-fix-01`. Only `src/components/ui/frosted-folder-lookbook.tsx` changed in the site. The spring maths (`step`, `pose`), timings, sizes and colours are untouched.

## What changed

1. **Sheen moved to transform/opacity.** The per-frame CSS variables (`--ffl-lx`, `--ffl-ly`, `--ffl-fl`) on the whole folder are gone. The light spot is now an oversized child moved with `transform`, and the glare band is drawn at full strength and faded with `opacity`. The maths gives the same pixels.
2. **Clip SVGs.** The binder-clip gloss now moves with a `transform` instead of its `x` attribute. The paper-clip gradient is only rewritten once it has turned by more than 0.75°, so it still follows the light on desktop and is never rewritten on touch.
3. **GPU layers only while moving.** `will-change: transform` is on the shell, prints, cover and binder clip only while the animation loop runs (a `data-moving` attribute on the root). With it always on, Edge drew the cover text with grayscale antialiasing at rest. The preview art also gets `contain: paint`.
4. **Phones/touch only: no backdrop blur while the cover swings.** Between 0° and 180° the cover drops `backdrop-filter`. An underlay in the average colour of the prints behind it (`rgba(195,206,211,.96)`) stands in for the blur. At rest the blur is unchanged.
5. **Phones/touch only: grain without blend mode.** The cover's noise layer uses plain `opacity: .03` instead of `mix-blend-mode: overlay` at `.11`. That opacity was tuned in Edge to the same brightness (mean shift 0.2/255) and the same graininess.
6. **Small stuff.** `transformOrigin` is only written when it changes. The pointer handler uses a rect cached on resize and scroll instead of calling `getBoundingClientRect` on every mouse move.

## Before / after

`node scripts/measure-fps.mjs <label>` was run against `vite preview` in visible windows, with the median of 3 runs. Desktop is Edge at 1440×900 with the CPU throttled 4× through CDP; phone is Playwright WebKit at 390×844, DPR 3, touch. Figures are fps / 95th percentile (ms) / worst frame (ms). The raw numbers are in `reports/01-measure/*/results.json`.

| Case | Before | After |
|---|---|---|
| Desktop, mouse tilt (4× CPU) | 48.3 / 25.1 / 41.6 | **120 / 8.4 / 8.5** |
| Desktop, open (4× CPU) | 91.3 / 25.0 / 33.2 | **119.6 / 8.4 / 16.8** |
| Desktop, close (4× CPU) | 98.9 / 24.9 / 41.7 | **120 / 8.4 / 8.5** |
| Phone, open (WebKit) | 4.7 / 540 / 540 | 5.8 / 399 / 399 |
| Phone, close (WebKit) | 3.6 / 413 / 413 | 5.4 / 306 / 306 |

At 4×, desktop hits the display cap (120 Hz) after fix 1 already. To see the remaining headroom I also ran it at **12×**:

| Case (12× CPU) | Before | After |
|---|---|---|
| Desktop, mouse tilt | 11.1 / 133 / 133 | 55.2 / 25.1 / 33.3 |
| Desktop, open | 60.6 / 83.4 / 117 | 80.0 / 25.0 / 75.0 |
| Desktop, close | 59.0 / 75.0 / 125 | 83.7 / 16.8 / 41.7 |

What each step did (4× desktop tilt, then phone open fps):

- fix 1: 48 → 120, phone 4.7 → 4.7
- fix 2: phone 5.6
- fix 3: phone 5.8
- fixes 4–5: phone 5.9
- fix 6: no change

Fix 1 is by far the biggest win.

**About the phone numbers:** Playwright's WebKit on Windows is not a good stand-in for an iPhone.

- It paints in software. At DPR 3 that alone limits it to about 5 fps whatever the page does.
- At DPR 1 it runs at about 38 → 40 fps, original vs fixes 1–3.
- **It does not draw `backdrop-filter` at all.** Screenshots with and without the blur are pixel-identical, so it cannot show what fixes 4 and 5 gain.

Those two changes rely on how Safari is known to handle a large blurred layer turning in 3D, and on a check in Edge (which does draw the blur) that they are hard to notice. **They still need a check on a real iPhone.**

## Do the desktop screenshots match?

I compared at-rest screenshots taken in a hidden browser (so the real mouse can't tilt the folder), with `node scripts/diff-shots.mjs before after`. Differences are on a 0–255 scale.

- **Desktop closed:** match. Largest difference is 4/255 on 0.02% of pixels, from gradient rounding.
- **Desktop open:** match. Largest difference is 3/255.
- **Desktop tilted and lifted** (mouse held still over the folder): match except the cover text, up to 47/255 on 0.09% of pixels. In the original the tilted cover text was drawn with grayscale antialiasing; now it uses the same subpixel antialiasing as at rest. You can only see it zoomed in.
- **Phone closed:** at most 8/255. This is the grain change (fix 5).
- **Phone open:** at most 6/255.
- **Phone mid-swing**, checked in Edge with the animation slowed 6×: the underlay looks like the blurred cover. Comparing the closed cover with the swing look gives a mean difference of 1/255. It only shows for the ~0.5 s the cover is moving.
- **Project page:** opening "Projects" from the folder and closing it with Escape works the same at both sizes, with no errors. Screenshots match the original: identical while the page is open, at most 3/255 (desktop) and 10/255 (phone) after closing.

`npm run build` (including `tsc --noEmit`) passes.

## Tried and dropped

- **Removing the cover's backdrop blur on phones at rest**, as the prompt suggested, with a more opaque top band. The CV print shows clearly through the cover without the blur, so I limited it to the swing.
- **Underlay at 85% and 92%:** a faint outline of the print still showed through at the top. 96% hides it.
- **Turning off the backdrop blur on desktop while the cover swings:** no measurable gain in Edge, even at 12× (two A/B runs each). It would also be visible when the swing starts, so desktop keeps the blur throughout.
- **`will-change` always on:** it changed how the cover text is drawn at rest (see fix 3).
- **Fix 3 measured on its own:** it made no measurable difference in Edge or in Windows WebKit. I kept it because it is the usual remedy for Safari repainting the SVG previews while they move, and it is switched off at rest.

## Still slow or unverified

- **Real iPhone and Mac Safari:** none of this has been tested on a real device. The backdrop blur on desktop Safari is still on during the swing.
- **The original is not the cause at 4×:** desktop runs at 120 fps at 4× throttle now. At 12× the remaining cost is mostly the 3D compositing and painting of the prints while they slide.

## Undo

```
git reset --hard before-lag-fix-01
```

## For later

`.claude/launch.json` pointed at a `New design` folder that no longer exists. It was fixed earlier in this session: it now runs `npm run dev` from the repo root. `.claude/` is untracked, so that change isn't in git.

## Tools added

- `scripts/measure-fps.mjs`: frame timing plus screenshots. Options:
  - `RUNS=0` for screenshots only
  - `THROTTLE=12` to slow the CPU more
  - `ONLY=desktop` or `ONLY=phone` to run one side
  - `CSS='...'` for A/B tests without a rebuild
- `scripts/diff-shots.mjs`: pixel diff between two runs.

Screenshots are written to `reports/01-measure/<label>/`. They are kept locally and git-ignored.
