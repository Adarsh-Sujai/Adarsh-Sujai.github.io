# 06 — First paint, first click, final polish

**Not tested on a real phone.** Phone figures come from Edge with touch emulation. All timings are a production build served
from this computer, so a real visit adds download time.

## Results

| | Before (end of 05) | Now |
|---|---|---|
| Navigation to the first visible part of the name, **first visit**, desktop | about 0.92 s | **0.65 s** |
| the same, **repeat visit** | about 0.27–0.30 s | **0.19 s** |
| First visit / repeat at 4× CPU slowdown, desktop | about 1.4 s / 1.1 s | 1.15 s / 0.65 s |
| First visit / repeat at 4× CPU slowdown, phone | about 1.4 s / not measured | 1.00 s / 0.71 s |
| Longest frame in the opening, desktop at 4× slowdown | 33.4 ms | **16.7 ms** (target 32) |
| Lighthouse mobile, median of 3 | not run | **100**, CLS 0, FCP 1.42 s, LCP 1.49 s |

"First visit" is a brand-new browser profile, with no files and no graphics programs stored: the worst case. "Before" is when
the opening's clock started, a few ms before the name shows. "Now" is `scripts/first-name.mjs`, median of 3.

## Fixes to the opening
1. **Phone start size.** The folder starts only as near as keeps its whole outline on screen (scale 1.15 at both 390×844 and
   360×640, was 1.35) and drops from up to 10% of the screen height above (was 3.5%). Checked at both sizes every 0.05 s.
2. **Ghost behind the veil.** Gone: at all seven warm-up moments, on desktop and phone, no pixel differs from the background.

## What changed for 06
1. **No flash.** `html{background:#090a08;color-scheme:dark}` is in the head. With no CSS file at all, the page is that colour.
2. **Ready before it starts.** The opening waits for the cover font and the folder's own images, for 0.8 s at most.
3. **A shorter dark wait.** The warm-up draws each moment once instead of twice. The pictures on the four prints cost about
   0.3 s of it, though the cover hides them, so they are now drawn one by one after the opening.
4. **Hover.** The clip loosens by 2.5° with the prints' rise, on the same spring. Left halfway (at 1.3°) it goes back to 0
   with no step over 0.14° per frame.
5. **Opening a print.** It covered half the distance in the first 80 ms, then showed a blank white page for about 150 ms. Now
   the print can be seen turning into the page.

   | `file-page.tsx` | Old | New |
   |---|---|---|
   | Page and print movement, opening and closing | `cubic-bezier(.2,.8,.2,1)` | `cubic-bezier(.3,.1,.15,1)` |
   | The page's content starts to fade in at | 42% of the time | 22% |

   The lengths are the same (640 and 600 ms).
6. **Keyboard focus.** After Escape closed the folder, focus stayed on a hidden print. It now goes to "Click to open".

## The first open: left alone
Recorded before any change: the clip moves at 0.01–0.19 s, the cover at 0.14–0.58 s, and the prints from 0.30 s. All four are in
place by **1.03 s** (target about 1.2 s). Each step starts before the last ends, and reversing halfway carries on from
where things are.

**The 75 ms frame from 04.** It is now 55–68 ms, comes once per browser profile (never on a repeat visit), and falls at 1.5 s, about half a
second after everything has stopped. It is the browser redrawing the folder sharply at its open size. I left it: nothing is
moving, so there is nothing to see. The ways to remove it are worse: drawing the pictures before the opening (0.3 s more
darkness), leaving the open folder slightly soft, or giving up the larger closed folder.

## A trade-off to know about
Drawing the pictures later moves that cost; it doesn't remove it. In a brand-new browser profile:
- just after the opening, while the folder rests, there are a few slow frames (the longest about 0.14 s);
- someone who clicks *during* the opening, or in the instant it ends, gets one pause of about 0.3 s as the folder opens.

Repeat visits don't have this. I preferred it to 0.3 s more darkness for every first visit. To go back, start `pics` at 4.

## Checks
All on the final production build: `cover-check` 15 of 15 sizes, `intro-check` 30 of 30, `keyboard-check` 10 of 10 (Tab, Enter,
Escape, visible focus ring, hover). `npm run build` passes.

Contact sheets: opening [desktop](05-measure/intro-desktop.png) and [phone](05-measure/intro-phone.png); in `06-measure/`:
hover, open, reverse halfway, and opening then closing a print (`click-sheets.mjs`).
