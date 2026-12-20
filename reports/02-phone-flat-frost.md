# 02: Phones get one flat frost layer and no tilt work

Follow-up to `01-first-section-lag.md`. Only phones and touch screens changed, meaning the same media query as 01: `(hover:none),(max-width:699px)`. Desktop looks and moves the same.

## What changed

All of it is in `src/components/ui/frosted-folder-lookbook.tsx`, and applies on phones only.

- **No tilt code.** The folder no longer listens to the pointer: the root and the folder get no pointer handlers. The frame loop skips the tilt and lift springs. The shell transform is a plain `translate3d` with no `rotateX` or `rotateY`. There are no sheen or light-spot updates, and the clip-light writes (paper clip gradient, binder clip gloss, wordmark light) don't run because the tilt never changes them. Tapping still opens and closes the folder; the swing and the prints sliding out are untouched.
- **One flat cover layer.**
  - The cover has no `backdrop-filter`, at rest or while moving.
  - Its background is one stack:
    - the resting light spot, as a fixed radial gradient in the same place and size it sits on desktop at rest;
    - the cover's own tint gradients;
    - an opaque base colour: the average of what the blur used to show. That is the prints (`rgb(195,206,211)`) while the cover is shut, and the table (`rgb(12,14,13)`) once it has turned past edge-on. The switch happens at 90°, where the cover can't be seen.
  - The sheen, spot and glare elements aren't rendered on phones, and the grain element is turned off.
  - The cover text, clips and spine are unchanged.
- **Grain dropped.**
  - The grain made no visible difference at phone size: with it the closed cover differed by at most 4/255.
  - Painted into the cover background, it made opening slower: in Edge at 20× CPU, opening dropped from 67 to 49 fps over 3 runs.
- **Gone on phones:** the moving glare that flashed across the cover mid-swing. The prompt asked for no moving parts.
- **Smaller changes:**
  - The wordmark's light direction is now written only when it changes. That's a small saving on desktop too, with no visual change.
  - The 01 rule that dropped the blur only during the swing (`data-swing`) is gone, replaced by the flat layer.

## Numbers

"Before" is the build at tag `before-phone-frost-02` (the end of round 01). Figures are the median of the runs: fps / 95th-percentile frame / worst frame, in ms.

| Case | Before | After |
|---|---|---|
| Desktop tilt, Edge 4× CPU | 120 / 8.4 / 8.5 | 120 / 8.4 / 8.5 |
| Desktop open, Edge 4× CPU | 119.6 / 8.4 / 16.8 | 119.2 / 8.4 / 24.9 |
| Desktop close, Edge 4× CPU | 120 / 8.4 / 8.5 | 119.6 / 8.4 / 16.6 |
| Phone open, WebKit | 5.8 / 399 / 399 | 6.2 / 356 / 356 |
| Phone close, WebKit | 5.4 / 306 / 306 | 5.5 / 292 / 292 |
| Phone open, Edge 390×844 @3x, 20× CPU (5 runs) | 62.6 / 33.3 / 158 | 61.8 / 33.4 / 142 |
| Phone close, same | 55.4 / 33.4 / 117 | 61.0 / 25.1 / 92 |

What the numbers do and don't show:

- **Desktop:** unchanged. The 24.9 ms worst frame is one frame out of 299.
- **WebKit:** it paints in software on Windows (about 5 fps at iPhone pixel density, whatever the page does), and it doesn't draw `backdrop-filter` at all. So it can't show what removing the blur saves.
- **Edge:** it does draw the blur, but on this PC's GPU, where it was cheap: before and after are about level even with the CPU slowed 20×. The saving this change is aimed at is a phone GPU re-blurring a turning layer every frame, which needs a real iPhone to measure (see the test link below).

## Desktop still matches

`node scripts/diff-shots.mjs 01-measure/after 02-measure/after-all` compares the post-01 screenshots with the new ones:

| Shot | Max difference | Pixels over 2/255 |
|---|---|---|
| desktop-closed | 0 | 0% |
| desktop-tilted | 4/255 | 0.01% |
| desktop-open | 0 | 0% |

A project page still opens from the folder and closes with Escape, on desktop and phone, with no console errors. `npm run build` passes.

## Screenshots

These are kept locally and are not in git. They were taken in Edge with phone emulation, because WebKit here doesn't draw the blur. A paused fake clock makes the mid-swing frame (35° into opening) the same every run.

- Side by side, before | after:
  - `reports/02-measure/phone-closed.png`
  - `reports/02-measure/phone-swing.png`
  - `reports/02-measure/phone-open.png`
- The single shots are in `reports/02-measure/before/` and `reports/02-measure/after/`.

The closed cover's average colour matches the old frosted one to within 0.2/255; the prints no longer show through. Mid-swing is a little darker, because the glare flash is gone. The open views match.

To take them again, with `vite preview` serving the build on port 4179 (the default):

```
node scripts/phone-shots.mjs after
node scripts/phone-shots.mjs --pair before after
```

## Test on your iPhone and Mac

`npx vite preview --host --port 4173` is running: **http://192.168.1.8:4173/**. Your phone or Mac must be on the same Wi-Fi.

Windows has no firewall rule that lets Node accept connections. If the page doesn't load on the phone, that is the likely cause. I didn't change any firewall settings: allow Node on private networks yourself if Windows asks.

## Tools

- `scripts/measure-fps.mjs`:
  - `OUT=02-measure` writes into this folder.
  - `PHONE=edge` measures the phone in Edge with phone emulation, at the CPU slowdown set by `THROTTLE`.
- `scripts/diff-shots.mjs` takes `round/label` paths, for example `02-measure/after-all`.
- `scripts/phone-shots.mjs` is new.

## Undo

```
git reset --hard before-phone-frost-02
```
