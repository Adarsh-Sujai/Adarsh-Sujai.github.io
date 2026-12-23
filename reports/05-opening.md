# 05 — "The name lands"

**Not tested on a real phone.** Phone figures come from Edge with touch emulation at 390×844.

Contact sheets, a frame every 0.1 s: [desktop](05-measure/intro-desktop.png), [phone](05-measure/intro-phone.png).

The old intro is gone: loose pages, `fly()`, direction arrays, ring, open-folder start, phases, "Skip intro" and the
swallowed press. The new one is `introTimeline()` in `frosted-folder-lookbook.tsx`: Web Animations that share one clock.

## Results

| Check | Desktop | Phone |
|---|---|---|
| Length | 2.4 s | 1.8 s |
| Large name to cover text, on the landing frame | 0.20 px off | 0.22 px off |
| Quietest 50 ms before 2.2 s (1.65 s on the phone) | 5,826 pixels still changing | 3,965 |
| Last frame against a plain load | same to the eye; text edges settle by under a pixel | same |
| Frame rate at 4× CPU slowdown | 118–119 fps | 120 fps |
| Longest frame at 4× | **33.4 ms** (target 32) | 8.6 ms |

- The desktop misses the frame target by about 1 ms, with one frame per run as the name starts to rise. At normal CPU
  speed that frame was 33 ms twice and 42 ms once in three runs.
- Presses at 0.3, 0.8, 1.3 and 1.9 s: on the folder (or hint) it opens at once; elsewhere the rest plays in about 0.2 s
  and it stays shut. Any key and scrolling do the same as a press elsewhere. Phone taps were tried at 0.3 and 1.0 s.
- Also passing: hidden tab (waits, pauses, carries on), resize in mid-intro, reduced motion (0.3 s fade), `/#projects`,
  a #link in mid-intro, reload, blocked storage, no console errors. Round 04's cover check still passes at all 15 sizes.

Scripts: `intro-sheet.mjs`, `intro-check.mjs`, and `intro-fps.mjs` (needs a production build).

## A freeze the contact sheets couldn't show
The first real-time run froze for about **0.55 s** just as the folder appeared, at any CPU speed. A browser that had already
drawn the page had no slow frame at all: it was one-time graphics warm-up. Two fixes:
1. **Rehearsal.** Seven key moments are drawn behind a dark veil before the clock starts, for 0.9 s at most.
2. Moving parts keep the picture the browser drew of them, instead of being redrawn as their size changes.

**The cost:** the screen stays dark a little longer before the name. Measured warm-up: 0.78 s on a first-ever visit in a
brand-new browser profile, 0.19 s once the browser has seen the page (0.94 s and 0.61 s at 4× slowdown). `REHEARSE_MAX`
sets the limit: lower means a shorter wait and a bigger risk of a hitch.

## What I changed from the timeline
- **The folder also drops 3.5% of the screen height and fades in over 0.38–0.82 s.** With size and tilt alone it seemed to
  appear rather than arrive, and a slower fade keeps the name readable over it.
- **The spine starts dim** and brightens at 0.76–1.08 s. At full brightness it swallowed the K and part of the A.
- **The papers start tucked in and slide out**; the middle one also starts straight, or its corner showed by the spine.
- **The prints rise a little further than a hover lifts them** (8.5% of the height, not 6%); at 6% it was hardly visible. It
  runs on the shared clock rather than the hover spring, so it also works on phones, where hover is off.
- **The clip bites at 1.59 s and the light starts then** (planned: 1.65 and 1.60), so the light comes from the bite.
- **The 1% overshoot is a 0.7% press down** after contact. The name changes hands as the folder passes its exact size.
- **The folder ignores the mouse until it has landed**, so the name can't miss it.
- **The start waits for the cover font for 0.8 s at most.** Prompt 06 asks for this too; the folder's images are not
  waited for yet.
