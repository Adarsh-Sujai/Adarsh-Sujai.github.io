# 04 — The closed folder as a finished first screen

**Not tested on a real phone.** Phone sizes were checked in Edge with touch emulation.

## Before and after (sizes as shown on screen)

| | Before, 1440×900 | After, 1440×900 | Before, 390×844 | After, 390×844 |
|---|---|---|---|---|
| Name | 7.4 px | **63.8 px** | 7 px | **42.4 px** |
| Supporting line | 7.4 px | 16.7 px | 7 px | 13 px |
| "Handle with care" | 7.4 px | 11.8 px | 7 px | 11 px |
| Hint text / hit area | 10 px / 26 px | 14 px / 44 px | 10 px / 26 px | 14 px / 44 px |
| Nearest text to a clip | 31 px | 120 px | 0 px (covered) | 84 px |

Contrast against the lightest pixel beside each text, at the five sizes: name 11.8:1 or more, supporting line 7.1:1,
footer 5.0:1, hint 11:1.

## What changed
1. **Name:** "Adarsh / K Sujai", 13% of the folder's width, lower left. "Portfolio" is gone from the cover; it stays in
   the page title and the hidden h1.
2. **Font:** Archivo Medium, self-hosted, **11.4 KB**, preloaded. The name uses the semi-expanded width (112.5%). The
   small text uses the normal width: semi-expanded at 13 px is 236 px wide and would nearly touch the cover's edge on a
   360 px phone. Blocking the font moved no text vertically and changed widths by 3.4 px at most.
3. **Supporting text:** "Software developer & data scientist", one line. The footer went to white and a little higher,
   because on the bright bottom edge it measured only 3:1.
4. **Hint:** "Click to open", or "Tap to open" on touch screens.
5. **Folder size:** kept 10% larger when closed, on stages 700 px and wider. It eases to the open size as the cover turns.
6. **Link preview:** the card repeated the name beside the new cover, so its text now says "Portfolio / Projects, skills
   and CV / Kochi", in the same font. Image and its alt text updated.

## Checks
- `node scripts/cover-check.mjs after`: 15 sizes from 320×568 to 2560×1440, all pass. The same script fails the old cover.
  Screenshots are in `04-measure/after/` (local only, like earlier rounds).
- Open layout: identical to before at all 15 sizes (0 px difference in the folder, prints and clip).
- `node scripts/cover-motion.mjs`: opening, closing and reversing halfway. The scale never changes by more than 0.0065 per
  1/60 s, and nothing jumps. Filmstrip: `04-measure/motion.png`.
- The current intro still ends on exactly the frame a normal load shows (desktop and phone), with no console errors.
- `npm run build` passes.

## Worth knowing
- **One longer frame after the first open.** With the larger closed folder, one frame of about 75 ms comes at 1.55 s, when
  the folder has already stopped and the browser redraws it sharply at its open size (4 runs of 4; not there at scale 1).
  While things move, the worst frame was 18–31 ms, against 20–22 ms without the scaling. Prompt 06 looks at the first
  open, so it can be weighed again there. To drop the larger size, set `CLOSED_SCALE` to 1.
- **A phone held sideways** (844×390) shows a folder under 200 px wide, so the supporting line takes two lines there.
- The page's meta description still says "aspiring software developer"; the prompt didn't ask to change it.
