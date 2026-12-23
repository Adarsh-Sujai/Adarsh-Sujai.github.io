# 07: The original cover, and the paper opening

**Not tested on a real phone or a slow connection.** Phone figures come from Edge with touch emulation, and everything was
served from this computer. The feel of the motion was judged from frames, not by watching it at full speed.

## The cover
Restored from `b959bee` in its own commit (`3b5f22b`). A fresh build of `b959bee` and the final build were compared at rest:

| Screen | Pixels that differ | After the opening has played |
|---|---|---|
| 1440x900 | 0 | 0 |
| 390x844 (1x and 3x) | 0 | 0 |
| 360x640, 768x1024, 1920x1080 | 0 | 0 |

Font, size, weight, spacing, colour and position of every line are identical too (`cover-compare.txt`).
How: `scripts/cover-same.mjs <reference url> <url>`. It has the browser draw the resting page afresh with the processor,
because the graphics card rounds a shade differently from run to run, even for the old build against itself. One earlier run,
with other checks running beside it, showed 3,665 differing pixels at 1920x1080 after the opening. That was before the
lettering fix below, and it did not come back in four later runs.

Kept from 06: the dark first paint, the card easing, and focus returning to the hint. The clip's 2.5 degree hover turn from 06
was not on the keep list, so it is gone.

## The opening
[Desktop](07-measure/intro-desktop.webp) (3.2 s), [phone](07-measure/intro-phone.webp) (2.6 s), and
[`b959bee` for comparison](07-measure/b959bee-desktop.webp) (about 5 s).

- 18 blank sheets on desktop, 11 on phones, each with its own hand-set direction, start, speed, size, turn, tilt and curve.
- The table is empty when the clock starts: not one pixel differs from the stage colour. Each piece starts just outside the
  screen as the camera sees it, and the first ones cross the edge 20 to 30 ms later.
  (Corrected after review: three sheets and the folder's back used to set off 60 to 170 ms before the clock, so they were
  already in view in the first frame, covering 15 to 17% of it. They now start at 0 to 55 ms and land when they did before.)
- They land crooked. The pile squares up while the cover swings shut (1.6 to 2.7 s) and the camera glides overhead.
- The clip bites at 2.7 s, the folder gives 3 px, one soft light crosses the cover, and the hint fades in.

### The four questions
| Question | Answer |
|---|---|
| Do sheets come from all sides? | Yes: every side and corner, three of them from close to the camera on desktop, two on phones. |
| Is any print visible? | No. With the prints painted magenta, no magenta pixel in any frame (every 50 ms, and just after the end). |
| Does the name move by itself? | No. The lettering has no animation; it is first seen at 2.15 s (phone 1.75 s) as the cover passes edge-on. |
| Is there a pause or a jump? | No. The quietest 50 ms still changes 3,048 pixels, and it ends exactly on the resting page. |

Beside `b959bee`: the same idea, with the paper arriving almost at once, more sheets in the air at once, overlapping
steps instead of three separate phases, and no prints, ring or fading text.

### Choices that differ from the prompt or `b959bee`
- The cover closes on a set curve, not the springs: they bounce, and the prompt rules bounces out.
- The spine arrives attached to the folder's back. Alone it looked like a stick flying past.
- Pressing early in the opening dims the table for a moment and brings up the closed folder; late, the rest plays quickly.
- The lettering is redrawn once at the end, because the browser otherwise keeps a slightly softer copy.

## Speed
Production build, new browser each time, three runs each:

| | Clock starts after navigation | Frames per second | Longest frame |
|---|---|---|---|
| Desktop | 0.61 to 0.63 s | 119 to 120 | 16.7 ms |
| Desktop, 4x CPU slowdown | 0.97 to 0.99 s | 110 to 115 | 25.1 ms |
| Phone size, 4x CPU slowdown | 0.87 to 0.89 s | 119 to 120 | 16.7 ms |

The screen is plain dark until the clock starts. Lighthouse mobile, median of 3: 99, CLS 0, LCP 1.83 s (measured before
the start times were corrected, not run again).

## Checks
- `intro-check` 34 of 34, now including the empty first frame: a click, double click, tap, Enter, Space or scroll at any point leaves the folder shut, there
  within 0.3 s; also resize, hidden tab, reduced motion, `#links` and once per tab.
- `keyboard-check` 10 of 10. Type check and `npm run build` pass.
- In one earlier run a browser tab crashed during the scroll test. The cause was not found. It did not happen again in 90
  repeats aimed at it or in the three full runs after.

Removed: `cover-check`, `cover-motion` and `first-name`, which tested the rejected cover and name landing.
