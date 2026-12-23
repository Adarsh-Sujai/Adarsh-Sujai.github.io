# 08: Real colour and contrast inside the folder

Committed locally, not pushed.

![Open folder, desktop: before above, after below](08-measure/desktop-open-before-after.webp)
![Open folder, phone: before left, after right](08-measure/phone-open-before-after.webp)
![The four cards close up](08-measure/cards-before-after.webp)

## What changed

- **Photos:** the portrait is in full colour, not retouched. The project screenshots are in colour at 86% saturation, so four side by side don't shout. `scripts/bake-assets.mjs` makes them (`photo-*.webp`, `PHOTO`; the duotone is gone). The five files the first screen uses come to about 33 KB; the duotone ones were about 34 KB.
- **Backdrops:** near-black charcoal, lit from the top left. The pale oval behind the objects had a visible edge and is gone.
- **Paper:** `#f6f4ef` for the prints, with matching off-whites for the certificates, envelope, CV, badge, business card, inner sheets and the opening's blank sheets. Lines, placeholder bars and secondary text are neutral.
- **Teal** stays on the folder, seal and ribbon, stamp, business card edge, and the Python and Git tags. Those two tags are a little darker so their white text reads better. Sleeves are clear grey; the GitHub and LinkedIn tiles, badge header and lanyard are dark or grey.
- **Inside pages:** paper, secondary text, rules and borders in `src/index.css` moved to match, since a card grows into its page. The card face used in that animation had its own copy of the old colour in `file-page.tsx`; that is fixed too.

## The closed cover

Three sheets peek out from behind the closed cover, so warmer paper did show at its edges (by up to 15 of 255). They keep their original colour while the folder is shut and change once, as the cover starts to lift, when only those thin edges show. On closing they change back when the cover is within 3 degrees of shut.

A gradual fade was tried first and dropped: it made the longest frame on the first click 50-58 ms instead of 17 (desktop, processor slowed 4x).

So the sheets that fly in during the opening are warm, and the visible edges turn cool as the cover lands.

## Checks

| Check | Result |
| --- | --- |
| `cover-same` against `b959bee` | At rest, 0 pixels differ in all six sizes. After the opening, see below |
| `intro-check`, run alone | 34 of 34 on the last run; see below |
| `keyboard-check` | 10 of 10 |
| Production build and type check | pass |
| Card to page and back, first and last card, desktop and phone | no colour flash in 11 frames each way ([desktop](08-measure/card-to-page-desktop.webp), [phone](08-measure/card-to-page-phone.webp)) |
| First click to open, 4x slower processor, 6 runs | longest frame 17 ms desktop, up to 18 ms phone; same as `b959bee` |
| Opening, frame rate | desktop 119-120 fps; desktop 4x slower 110-112; phone 4x slower 120. No frame over 25 ms |

Contrast: card names 14.6:1, card details 5.5:1, small print on the darkest preview paper 4.7:1.

Opening frames: [desktop](08-measure/intro-desktop.webp), [phone](08-measure/intro-phone.webp).

## Not right, or not tested

- **One unexplained cover difference.** In two full `cover-same` runs the tablet size (768x1024) differed after the opening: 59,889 pixels, by up to 28 of 255, in the middle of the cover. The same comparison at rest was identical. It did not come back in 55 targeted repeats, so I have no picture of it and don't know the cause.
- **One timing miss.** In one `intro-check` run, a click on the hint took 325 ms to finish the opening (limit 320). It took 268 ms on the next run.
- The small teal numbers on the inside pages are about 3.1:1 on the new paper (3.2:1 before). They were below 4.5:1 already and I left them.
- The previews' tiniest lettering, such as the certificate's date, is decoration and too small to read on a phone, as before.
- Lighthouse was not rerun. Not tried on a real phone. Motion was judged from still frames and frame times.
