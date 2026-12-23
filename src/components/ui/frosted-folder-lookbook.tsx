"use client"

import * as React from "react"
import { GRAIN, SHADOW } from "@/assets/baked"
import { BakedImage } from "@/lib/baked"

/* Frosted Folder Lookbook: a translucent plastic document folder on a dark table. It turns
   toward the pointer, a sheen crosses the plastic and the clips catch the light. Hovering
   lifts the prints inside. Opening it pulls the binder clip off, swings the cover round its
   spine until it lands, and slides the prints out over the table; closing puts it all back. */

/* Portfolio edits (see CREDITS.md): no remote demo images; a print can show a React `preview`
   instead of a photo; prints are buttons once the folder is open (onSheetSelect); `open` lets the
   page drive the folder; `suspended` parks it behind a dialog; `hiddenSheet` hides the print whose
   page is out; the ref exposes each print's element and pose for shared-element transitions. */

export type FolderSheet = {
  /** Portrait photo, about 3:4. Ignored when `preview` is given. */
  image?: string
  /** A composition drawn in the photo area instead of an image. */
  preview?: React.ReactNode
  alt?: string
  /** Small caps label, e.g. "Look 01". */
  code?: string
  title: string
  detail?: string
}

export type FrostedFolderLookbookProps = {
  /** Cover title, set in spaced capitals. */
  title?: string
  subtitle?: string
  /** Third cover line, e.g. a place and a year. */
  line?: string
  /** Small line at the bottom-left of the cover. */
  footer?: string
  /** Liquid chrome wordmark at the bottom-right of the cover. Keep it short. */
  wordmark?: string
  /** The sheets inside; the first four are used. */
  sheets?: FolderSheet[]
  openLabel?: string
  closeLabel?: string
  /** Plastic colour. */
  tint?: string
  /** Sheet paper colour. */
  paper?: string
  /** Stage colour. */
  background?: string
  defaultOpen?: boolean
  /** Controlled open state; leave undefined to let the folder manage itself. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Called when an open print is clicked or activated from the keyboard. */
  onSheetSelect?: (index: number) => void
  /** Index of a print to hide (its page is showing), or null. */
  hiddenSheet?: number | null
  /** While true (a dialog covers the folder) Escape and the pointer tilt are ignored. */
  suspended?: boolean
  /** play the opening animation on mount (ignored if the folder starts open) */
  intro?: boolean
  /** the opening animation finished or was cut short */
  onIntroEnd?: () => void
  height?: string
  className?: string
  ref?: React.Ref<FolderHandle>
}

export type SheetPose = { el: HTMLElement; rotate: number; width: number; height: number }
export type FolderHandle = { getSheet: (index: number) => SheetPose | null }

// #region geometry
/* Pure layout and motion maths: no DOM. The scene is a flat lay seen from above, so nothing "falls":
   things slide on the table, swing on the spine and settle on springs. step() advances the springs,
   pose() turns their state into positions. */
const ASPECT = 0.75
const SPINE = 0.07
const HINT_H = 26
const PRINT_RATIO = 1.36
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

/* Blank pages that stay in the folder: centre offset, size (fractions of the folder) and angle. */
const PAPER = [
  { dx: 0.05, dy: -0.04, w: 0.9, h: 0.955, r: -1.6 },
  { dx: 0.062, dy: 0.004, w: 0.94, h: 0.93, r: 1.1 },
  { dx: 0.055, dy: 0.036, w: 0.86, h: 0.96, r: -0.5 },
]
/* The prints on top of them: sideways offset (of the folder width) and angle of each in the stack. */
const STACK = [
  { dx: -0.02, r: -2.2 },
  { dx: 0.025, r: 1.4 },
  { dx: -0.01, r: -0.8 },
  { dx: 0.015, r: 0.6 },
]
const SPREAD_R = [-3, 1.6, -1.4, 2.8]

function layoutFor(W: number, H: number, n: number) {
  const compact = W < 700
  const g = compact ? 16 : W < 1100 ? 40 : 56
  const vp = compact ? 18 : 28
  // the folder sits midway between the top of the stage and the hint under it
  const cy = (H - vp - HINT_H) / 2
  const areaH = cy * 2 - vp * 2
  // wide stages fit the open spread and the set-aside clip beside it; on phones the opened cover hangs off the left edge
  const fh = Math.max(120, Math.round(compact ? Math.min(areaH / 1.14, (W - g * 2) / 1.1 / ASPECT) : Math.min(areaH / 1.3, H * 0.66, (W / 2 - g) / 1.23 / ASPECT)))
  const fw = Math.round(fh * ASPECT)
  const closed = { x: W / 2 - fw / 2, y: cy - fh / 2 }
  // prints keep one size, in the folder and on the table
  const cols = compact ? 2 : Math.max(1, n)
  const rows = Math.ceil(Math.max(1, n) / cols)
  const gap = Math.max(12, Math.round(fw * 0.06))
  // a turned print is wider than its box: keep the turned corners inside the gutter too
  const turn = Math.sin(((compact ? 1.5 : 3) * Math.PI) / 180) * (PRINT_RATIO / 2)
  const pw = Math.floor(Math.min((W - g * 2 - gap * (cols - 1)) / (cols + turn * 2), fw * 0.66, compact ? (fh * 1.1 - gap * (rows - 1)) / rows / PRINT_RATIO : fw))
  const ph = Math.round(pw * PRINT_RATIO)
  const cards = []
  for (let i = 0; i < n; i++) {
    const c = i % cols
    const r = Math.floor(i / cols)
    const inRow = Math.min(cols, n - r * cols)
    cards.push({
      x: W / 2 + (c - (inRow - 1) / 2) * (pw + gap),
      y: cy + (r - (rows - 1) / 2) * (ph + gap),
      r: compact ? SPREAD_R[i % 4] * 0.5 : SPREAD_R[i % 4],
    })
  }
  // binder clip: where its jaw sits on the folder edge, and where it comes to rest on the table once pulled off
  const bcW = fw * (compact ? 0.24 : 0.27)
  const jaw = { x: closed.x + fw - (bcW * 8) / 120, y: closed.y + fh * 0.415 }
  const hintTop = H - vp - HINT_H
  const rest = compact
    ? { x: W / 2 + fw * 0.3, y: closed.y + fh + (hintTop - closed.y - fh) * 0.52, r: -16 }
    : { x: jaw.x + fw * 0.43 + bcW * 0.92, y: closed.y + fh * 0.97, r: 18 }
  const via = compact ? { x: jaw.x + bcW * 0.55, y: jaw.y + (rest.y - jaw.y) * 0.35 } : { x: jaw.x + (rest.x - jaw.x) * 0.85, y: jaw.y }
  return { W, H, compact, g, vp, cy, fw, fh, closed, pw, ph, gap, cards, n, bcW, jaw, rest, via }
}

type Layout = ReturnType<typeof layoutFor>
type Motion = { cover: number; vc: number; clip: number; vk: number; prints: number[]; vp: number[] }

function restState(n: number, open: boolean): Motion {
  const v = open ? 1 : 0
  return { cover: v, vc: 0, clip: v, vk: 0, prints: Array.from({ length: n }, () => v), vp: Array.from({ length: n }, () => 0) }
}

/* Advance the springs by ms. Order comes from conditions, not from a clock:
   opening: the clip comes off, then the cover swings and lands, then prints leave from the top of the stack;
   closing: prints go home from the bottom of the stack, then the cover swings shut, then the clip goes back on.
   Returns true once everything is at rest. */
function step(S: Motion, open: boolean, ms: number) {
  const n = S.prints.length
  let left = Math.min(ms, 100) / 1000
  while (left > 1e-6) {
    const dt = Math.min(left, 0.008)
    left -= dt
    // clip: critically damped slide
    const clipTo = open || S.cover > 0.02 ? 1 : 0
    S.vk += ((clipTo - S.clip) * 110 - S.vk * 19) * dt
    S.clip += S.vk * dt
    // cover: swings on the spine toward a point just past the table, so it lands with speed and bounces once or twice
    let home = true
    for (let i = 0; i < n; i++) if (S.prints[i] > 0.06) home = false
    const coverTo = open ? (S.clip > 0.4 || S.cover > 0.001 ? 1.07 : -0.07) : home ? -0.07 : 1.07
    S.vc += ((coverTo - S.cover) * 22 - S.vc * 5.4) * dt
    S.cover += S.vc * dt
    if (S.cover > 1) {
      S.cover = 1
      S.vc = S.vc > 0.3 ? -S.vc * 0.3 : 0
    } else if (S.cover < 0) {
      S.cover = 0
      S.vc = S.vc < -0.3 ? -S.vc * 0.24 : 0
    }
    // prints: each waits for its neighbour to get going, then slides out on a slightly springy pull
    for (let i = 0; i < n; i++) {
      const p = S.prints[i]
      const to = open
        ? (S.cover > 0.56 && (i === n - 1 || S.prints[i + 1] > 0.2)) || p > 0.02
          ? 1
          : 0
        : i === 0 || S.prints[i - 1] < 0.8 || p < 0.98
          ? 0
          : 1
      S.vp[i] += ((to - p) * 90 - S.vp[i] * 15.5) * dt
      S.prints[i] = p + S.vp[i] * dt
    }
  }
  const goal = open ? 1 : 0
  let still = Math.abs(S.clip - goal) < 0.002 && Math.abs(S.vk) < 0.02 && S.cover === goal && S.vc === 0
  for (let i = 0; i < n; i++) if (Math.abs(S.prints[i] - goal) > 0.002 || Math.abs(S.vp[i]) > 0.02) still = false
  if (still) {
    S.clip = goal
    S.vk = 0
    for (let i = 0; i < n; i++) {
      S.prints[i] = goal
      S.vp[i] = 0
    }
  }
  return still
}

/* lift: 0..1, how far a hover has raised the prints inside the closed folder. */
function pose(L: Layout, S: Motion, lift: number) {
  const angle = clamp01(S.cover) * 180
  const cos = Math.cos((angle * Math.PI) / 180)
  // the camera keeps the whole folder centred as the cover unfolds to the left; on phones the back cover stays put
  const leftEdge = L.compact ? 0 : Math.min(0, SPINE * L.fw + (1 - SPINE) * L.fw * cos)
  const bx = L.W / 2 - (leftEdge + L.fw) / 2
  const by = L.closed.y
  const prints = []
  for (let i = 0; i < L.n; i++) {
    const k = STACK[i % 4]
    const p = S.prints[i]
    const pc = clamp01(p)
    const hx = bx + L.fw * (0.535 + k.dx)
    const hy = by + L.fh * (0.04 + i * 0.012) + L.ph / 2 - lift * (1 - clamp01(S.cover * 6)) * (0.06 + 0.012 * i) * L.fh
    const c = L.cards[i]
    // a sliding print swings a little against its direction of travel and straightens as it stops
    const swing = Math.max(-5, Math.min(5, S.vp[i] * 1.5)) * (c.x < hx ? 1 : -1)
    prints.push({
      x: hx + (c.x - hx) * p,
      y: hy + (c.y - hy) * p,
      r: k.r + (c.r - k.r) * p + swing * Math.sin(pc * Math.PI),
      p,
    })
  }
  // clip: along a curve from the jaw position to its resting place, turning as it goes
  const u = Math.max(0, Math.min(1.02, S.clip))
  const jx = (1 - u) * (1 - u) * L.jaw.x + 2 * (1 - u) * u * L.via.x + u * u * L.rest.x
  const jy = (1 - u) * (1 - u) * L.jaw.y + 2 * (1 - u) * u * L.via.y + u * u * L.rest.y
  return {
    bx,
    by,
    angle,
    // the cover is edge-on at 90deg: its printed face and the print order change there, where neither shows
    front: angle < 90,
    // glare as the plastic swings through the light
    flash: Math.sin((angle * Math.PI) / 180) * 0.2,
    clip: { x: jx, y: jy, r: L.rest.r * u },
    prints,
  }
}
// #endregion

// the cover's tint: an edge glow across, and a darkening band down
const COVER_TINT =
  "linear-gradient(90deg,color-mix(in srgb,var(--ffl-tint) 30%,transparent),transparent 9%,transparent 93%,color-mix(in srgb,var(--ffl-tint) 26%,transparent))," +
  "linear-gradient(180deg,color-mix(in srgb,var(--ffl-tint) 50%,rgba(8,44,56,.5)),rgba(7,42,54,.93) 18%,rgba(4,24,36,.97) 56%,rgba(5,36,48,.93) 80%,color-mix(in srgb,var(--ffl-tint) 60%,rgba(5,34,45,.7)))"

/* The cover is one flat, opaque layer of frosted plastic on every device (no backdrop blur): its tint gradients over a
   solid colour, the average of what the blur used to show behind it. That is the prints while the cover is shut and the
   table once it has turned past edge-on (it switches at 90deg, where the cover can't be seen). The folder lies a little
   differently over the prints on wide screens and phones, so each has its own average. */
const UNDER_WIDE = "rgb(179,193,198)"
const UNDER_COMPACT = "rgb(195,206,211)"
const UNDER_BACK = "rgb(12,14,13)"
/* Touch screens and narrow windows (html.lite, set in index.html) have no mouse tilt, so the light spot is painted where
   it rests: the desktop spot is drawn on a box twice the cover's size, so its 30% 23% is 60% 46% of the cover, at 50% 38%. */
const FLAT_SPOT = "radial-gradient(60% 46% at 50% 38%,rgba(214,250,255,.26),rgba(214,250,255,.06) 46%,transparent 70%)"
// the five angles the paper clip's metal is drawn at; the tilt cross-fades the two either side of its angle
const CLIP_ANGLES = [-56, -19, 18, 55, 92]
/* a print's box reaches this far past the print (see .ffl-sheet): enough for its shadow and the hover lift's bigger
   one (0 26px 44px -14px, raised 8px), and the focus ring */
const PAD_X = 32
const PAD_TOP = 16
const PAD_BOTTOM = 60
const isLite = () => typeof document !== "undefined" && document.documentElement.classList.contains("lite")

const CSS =
  // the stage is its own island: nothing that moves inside it makes the browser lay out or repaint anything outside
  ".ffl-root{position:relative;overflow:hidden;width:100%;background:var(--ffl-bg);color:#dff3f6;font-family:ui-sans-serif,system-ui,-apple-system,'Helvetica Neue',Arial,sans-serif;-webkit-font-smoothing:antialiased;isolation:isolate;contain:layout paint}" +
  ".ffl-root img{max-width:none}" +
  ".ffl-glow{position:absolute;inset:0;pointer-events:none;background:radial-gradient(52% 46% at 50% 47%,color-mix(in srgb,var(--ffl-tint) 13%,transparent),transparent 72%)}" +
  ".ffl-rig{position:absolute;inset:0;perspective:1900px}" +
  // the tilt pivots on the middle of the stage; the transform written each frame carries that point itself (see paint)
  ".ffl-shell{position:absolute;left:0;top:0;perspective:2600px;transform-origin:0 0;cursor:pointer;-webkit-tap-highlight-color:transparent}" +
  ".ffl-back{position:absolute;inset:0;z-index:1;border-radius:3px 11px 11px 3px;background:linear-gradient(180deg,color-mix(in srgb,var(--ffl-tint) 46%,#06222b),#082a35 34%,#061d27 70%,color-mix(in srgb,var(--ffl-tint) 52%,#06222b));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ffl-tint) 46%,transparent),0 40px 80px -30px rgba(0,0,0,.8)}" +
  ".ffl-tab{position:absolute;z-index:1;left:100%;top:52%;width:3.6%;height:25%;margin-left:-1px;border-radius:0 7px 7px 0;background:linear-gradient(180deg,color-mix(in srgb,var(--ffl-tint) 62%,#06222b),color-mix(in srgb,var(--ffl-tint) 36%,#06222b));box-shadow:inset -1px 0 0 color-mix(in srgb,var(--ffl-tint) 70%,#fff)}" +
  ".ffl-paper{position:absolute;z-index:1;border-radius:2px;background:linear-gradient(180deg,#ebe9e4,#dfdcd6);box-shadow:0 0 0 1px rgba(10,40,50,.12),0 6px 16px -8px rgba(0,0,0,.5)}" +
  /* The sheets peek out from behind the closed cover, which keeps its original look: there they have their first, cooler
     colour. It changes once, just as the cover leaves (see paint), when only those thin edges show: fading it instead
     cost a long frame on the first click. */
  "[data-shut] .ffl-paper:not(.ffl-loose){background:linear-gradient(180deg,#e2ebef,#d3dfe5)}" +
  ".ffl-ruled:after{content:'';position:absolute;inset:9% 11% 12%;background:repeating-linear-gradient(180deg,transparent 0 3.2%,rgba(74,66,52,.13) 3.2% 3.5%)}" +
  /* a print's box reaches past the print (PAD_X, PAD_TOP, PAD_BOTTOM), so its shadow (and the hover lift's bigger one)
     stays inside it: the box can then contain its own paint, and a moving print repaints nothing but itself. The
     margin lets the pointer through to what is underneath. */
  ".ffl-sheet{position:absolute;left:0;top:0;z-index:2;contain:layout paint;isolation:isolate;pointer-events:none}" +
  ".ffl-sheet>.ffl-in{left:" + PAD_X + "px;top:" + PAD_TOP + "px;width:calc(100% - " + PAD_X * 2 + "px);height:calc(100% - " + (PAD_TOP + PAD_BOTTOM) + "px);pointer-events:auto}" +
  // own GPU layers for the moving parts, but only while they move: at rest the text keeps its normal (sharper) rendering
  "[data-moving] .ffl-shell,[data-moving] .ffl-sheet,[data-moving] .ffl-cover,[data-moving] .ffl-bclip,[data-moving] .ffl-spot{will-change:transform}" +
  "[data-moving] .ffl-glare{will-change:opacity}" +
  ".ffl-in{position:absolute;inset:0;display:flex;flex-direction:column;padding:var(--ffl-m);background:var(--ffl-paper);border-radius:2px;box-shadow:0 0 0 1px rgba(40,36,30,.16),0 10px 24px -10px rgba(0,0,0,.62);transition:transform .38s cubic-bezier(.2,.8,.2,1),box-shadow .38s}" +
  ".ffl-photo{position:relative;flex:1 1 0;min-height:0;overflow:hidden;contain:paint;background:#1c1d1e}" +
  ".ffl-photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}" +
  ".ffl-cap{flex:none;display:grid;grid-template-columns:1fr auto;column-gap:8px;row-gap:3px;align-items:baseline;padding-top:var(--ffl-m);color:#10242b;font-size:var(--ffl-c);line-height:1.25}" +
  ".ffl-name{font-weight:600;letter-spacing:-.005em;white-space:nowrap}" +
  ".ffl-code{font-size:.78em;letter-spacing:.16em;text-transform:uppercase;color:#66635d;white-space:nowrap}" +
  ".ffl-det{grid-column:1 / -1;font-size:.86em;color:#66635d;white-space:nowrap}" +
    ".ffl-open .ffl-sheet:hover .ffl-in{transform:translateY(-8px);box-shadow:0 0 0 1px rgba(40,36,30,.14),0 26px 44px -14px rgba(0,0,0,.7)}" +
  ".ffl-cover{position:absolute;z-index:3;top:0;bottom:0;right:0;border-radius:2px 11px 11px 2px;" +
  "background:" + COVER_TINT + ";background-color:" + UNDER_WIDE + ";" +
  "box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ffl-tint) 62%,transparent),inset 0 0 46px color-mix(in srgb,var(--ffl-tint) 20%,transparent)}" +
  ".ffl-compact .ffl-cover{background-color:" + UNDER_COMPACT + "}" +
  ".ffl-cover[data-back]{background-color:" + UNDER_BACK + "}" +
  // grain: one small tile (GRAIN_URL, baked by scripts/bake-assets.mjs), faint, with no blend mode
  ".ffl-cover:before{content:'';position:absolute;inset:0;border-radius:inherit;background-image:url(GRAIN_URL);background-size:128px 128px;opacity:GRAIN_OPACITY;pointer-events:none}" +
  ".ffl-sheen{position:absolute;inset:0;overflow:hidden;border-radius:inherit;pointer-events:none;contain:layout paint}" +
  /* the light spot is drawn on a box the cover's size, centred and scaled up 2x (so it covers twice the cover, the
     reach it needs to follow the pointer, without a texture twice the cover's size), and moved with transform */
  ".ffl-spot{position:absolute;inset:0;background:radial-gradient(30% 23% at 50% 50%,rgba(214,250,255,.26),rgba(214,250,255,.06) 46%,transparent 70%);transform:translate3d(0,-12%,0) scale(2)}" +
  ".ffl-glare{position:absolute;inset:0;background:linear-gradient(100deg,transparent 22%,rgb(226,252,255) 50%,transparent 78%);opacity:0}" +
  // touch screens and narrow windows: no sheen elements; the resting light spot is part of the cover's background
  "html.lite .ffl-cover{background-image:" + FLAT_SPOT + "," + COVER_TINT + "}" +
  ".ffl-face{position:absolute;inset:0}" +
  ".ffl-head{position:absolute;left:13.5%;right:9%;top:30.5%;display:grid;row-gap:.9em;text-transform:uppercase;font-size:var(--ffl-s);letter-spacing:.3em;line-height:1;color:rgba(223,243,246,.86)}" +
  ".ffl-title{margin:0 0 .25em;font-size:var(--ffl-t);font-weight:400;letter-spacing:.2em;color:#f1fbfc}" +
  ".ffl-head p{margin:0}" +
  ".ffl-head p.ffl-line{letter-spacing:.22em;line-height:1.75;margin-top:-.38em;text-wrap:balance}" +
  ".ffl-foot{position:absolute;left:13.5%;right:8%;bottom:4.2%;display:flex;align-items:center;justify-content:space-between;gap:6%}" +
  ".ffl-foot p{margin:0;flex:none;text-transform:uppercase;font-size:var(--ffl-s);letter-spacing:.3em;line-height:1;color:rgba(223,243,246,.8)}" +
  ".ffl-mark{flex:0 1 54%;min-width:0;height:auto;display:block;overflow:visible}" +
  ".ffl-spine{position:absolute;z-index:4;left:0;top:0;bottom:0;border-radius:3px 0 0 3px;pointer-events:none;background:linear-gradient(90deg,rgba(246,252,252,.92),rgba(196,232,236,.62) 30%,rgba(238,249,250,.74) 34%,rgba(160,216,223,.5) 63%,rgba(230,247,249,.6) 67%,rgba(120,196,206,.36));box-shadow:inset 1px 0 0 rgba(250,254,254,.8),-10px 0 26px -12px rgba(190,236,241,.4)}" +
  // the clips' shadows are pre-blurred images inside each clip's SVG (SHADOW in assets/baked), so they move with it
  ".ffl-pclip{position:absolute;left:5.6%;overflow:visible;pointer-events:none}" +
  ".ffl-bclip{position:absolute;z-index:9;left:0;top:0;overflow:visible;pointer-events:none}" +
  ".ffl-hint{position:absolute;left:0;right:0;margin:0 auto;width:max-content;display:flex;align-items:center;gap:.9em;padding:0 14px;border:0;background:none;cursor:pointer;color:rgba(223,243,246,.62);font:inherit;font-size:10px;line-height:1;letter-spacing:.3em;text-transform:uppercase;border-radius:999px;transition:color .25s}" +
  ".ffl-hint:hover{color:#f1fbfc}" +
  ".ffl-hint:focus-visible{outline:1px solid color-mix(in srgb,var(--ffl-tint) 80%,#fff);outline-offset:2px}" +
  ".ffl-hint i{display:block;width:5px;height:5px;border-radius:50%;background:var(--ffl-tint);box-shadow:0 0 10px var(--ffl-tint)}" +
  "button.ffl-in{margin:0;border:0;width:100%;height:100%;text-align:left;font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}" +
  ".ffl-open button.ffl-in:focus-visible{outline:2px solid var(--ffl-tint);outline-offset:3px;transform:translateY(-8px)}" +
  ".ffl-photo>.ffl-pv{position:absolute;inset:0}" +
  ".ffl-sheet.ffl-gone{visibility:hidden}" +
  ".ffl-root.ffl-compact .ffl-cap{grid-template-columns:1fr}.ffl-root.ffl-compact .ffl-code{grid-row:1;font-size:.72em}.ffl-root.ffl-compact .ffl-name,.ffl-root.ffl-compact .ffl-det{white-space:normal}" +
  /* Opening animation (paperTimeline() runs it). The prints aren't there at all until it is over. Every moving part keeps
     the picture the browser drew of it, instead of being drawn again whenever its size changes. */
  ".ffl-intro .ffl-sheet{visibility:hidden}" +
  ".ffl-intro .ffl-rig,.ffl-intro .ffl-shell,.ffl-intro .ffl-back,.ffl-intro .ffl-tab,.ffl-intro .ffl-paper,.ffl-intro .ffl-bclip,.ffl-intro .ffl-spine,.ffl-intro .ffl-cover{will-change:transform}" +
  ".ffl-intro .ffl-glow,.ffl-intro .ffl-hint,.ffl-band{will-change:transform,opacity}" +
  // the paper flies over the open cover, and lies under it once it has swung past edge-on (see paint)
  "[data-over] .ffl-paper{z-index:5}" +
  // loose pages are not all from the same ream
  ".ffl-t1{background:linear-gradient(180deg,#f3f1ed,#e7e4de)}.ffl-t2{background:linear-gradient(180deg,#dfdcd6,#d1cdc6)}" +
  ".ffl-light{position:absolute;inset:0;overflow:hidden;border-radius:inherit;pointer-events:none;contain:layout paint}" +
  ".ffl-band{position:absolute;inset:0;opacity:0;background:linear-gradient(105deg,transparent 22%,rgba(226,252,255,.2) 50%,transparent 78%)}" +
  ".ffl-veil{position:absolute;inset:0;background:var(--ffl-bg);opacity:.999;pointer-events:none}" +
  "@media (prefers-reduced-motion:reduce){.ffl-in,.ffl-hint{transition:none}.ffl-open .ffl-sheet:hover .ffl-in,.ffl-open button.ffl-in:focus-visible{transform:none}}"

/* The old grain was white fractal noise at .55 alpha, at .11 opacity in overlay blend. Over the dark cover (about 10%
   grey) overlay brightens by about value x alpha, where a plain layer adds alpha x (1 - value): the same average lift
   comes from about a ninth of the opacity. */
const GRAIN_OPACITY = ".012"
const STYLE = CSS.replace("GRAIN_URL", GRAIN).replace("GRAIN_OPACITY", GRAIN_OPACITY)

/* The opening: blank sheets sweep in from all round the table, slide over each other into a pile, and the cover swings
   shut over it while the camera glides overhead.
   Everything runs on one clock, in ms. The flying parts are Web Animations that all start together and carry their own
   delay, so they can be paused, sped up or moved to any time as one; the cover follows the same clock (see drive()). */
const INTRO_MS = 3200
const LITE_RATE = 3200 / 2600 // touch screens and narrow windows play it in 2.6 s
const SHUT = [1600, 2700] // the cover leaves the table, and is closed
const SQUARE = [1680, 2520] // the pile squares itself up
const BITE = 2700 // the clip closes on the folder
/* The first time a browser draws all this it needs a while to prepare it for the graphics card, which would freeze the
   shot. So these moments are drawn first, behind a veil the colour of the stage (just short of opaque: what an opaque one
   covers isn't drawn), and the clock starts after that. */
const REHEARSE = [1500, 2200, 2900, 1000, 600, 250, 0]
const REHEARSE_MAX = 900 // ms; then it starts anyway
// as good as invisible, but the browser keeps what it has drawn ready (at 0 it throws it away)
const UNSEEN = 0.0015

/* One flight. dir: where it comes from, in degrees clockwise from the right; at, ms: when; near: its size at the start,
   above 1 is close to the camera; spin: degrees it turns on the way; tilt: how far it leans, about x and y; bow: how far
   its path bends, as a part of its length; rest: where it lands, off its place (parts of the folder's size, degrees). */
type Flight = { dir: number; at: number; ms: number; near: number; spin: number; tilt: [number, number]; bow: number; rest: [number, number, number] }
const flight = (dir: number, at: number, ms: number, near: number, spin: number, tilt: [number, number], bow: number, rest: [number, number, number] = [0, 0, 0]): Flight => ({ dir, at, ms, near, spin, tilt, bow, rest })

/* The loose pages, there only during the opening: they end up under the pages that stay. In the order they lie, bottom to
   top. Starts come in gusts, and none is before 0: the table is empty when the clock starts. Phones get the ones marked
   lite. */
type Loose = { f: Flight; tone: 0 | 1 | 2; ruled?: boolean; lite?: boolean }
const LOOSE: Loose[] = [
  { f: flight(207, 0, 1010, 1.25, -74, [22, -14], 0.16, [-0.014, 0.012, -3.4]), tone: 0, lite: true },
  { f: flight(38, 35, 885, 1.7, 96, [-16, 24], -0.2, [0.016, -0.01, 2.8]), tone: 1, ruled: true, lite: true },
  { f: flight(318, 55, 1175, 0.74, -46, [26, 10], 0.12, [0.006, 0.016, -1.7]), tone: 2 },
  { f: flight(131, 20, 1000, 1.5, 63, [14, 28], 0.22, [-0.018, -0.006, 3.6]), tone: 0, lite: true },
  { f: flight(269, 95, 1330, 0.68, -112, [-30, -8], -0.15, [0.012, 0.008, -2.3]), tone: 1, lite: true },
  { f: flight(84, 160, 930, 2.5, 34, [-24, -12], 0.1, [-0.006, -0.016, 1.5]), tone: 2 },
  { f: flight(4, 335, 1170, 0.95, 82, [10, -30], 0.24, [0.02, 0.004, 4.1]), tone: 0, ruled: true, lite: true },
  { f: flight(231, 370, 1090, 1.35, -57, [20, 20], -0.18, [-0.01, 0.014, -2.9]), tone: 1 },
  { f: flight(157, 400, 1240, 0.84, 124, [-12, 26], 0.14, [-0.02, -0.012, 2.1]), tone: 2 },
  { f: flight(294, 445, 990, 1.6, -86, [-26, 14], 0.2, [0.008, -0.014, -3.8]), tone: 0, lite: true },
  { f: flight(60, 525, 1130, 1.1, -39, [18, -22], -0.24, [0.014, 0.01, 1.9]), tone: 1, ruled: true },
  { f: flight(186, 560, 940, 2.2, 51, [-14, -26], 0.12, [-0.016, 0.006, -1.4]), tone: 0, lite: true },
  { f: flight(343, 700, 1200, 0.8, -97, [24, 16], -0.13, [0.018, -0.008, 3.2]), tone: 2 },
  { f: flight(109, 815, 1030, 1.4, 71, [-20, 18], 0.19, [-0.008, 0.012, -2.6]), tone: 1, lite: true },
  { f: flight(251, 850, 1090, 1.15, -64, [16, -24], 0.17, [0.01, -0.01, 2.4]), tone: 0 },
]
// the three that stay come last, on top
const PAPER_FLY = [
  flight(24, 900, 1110, 1.3, 88, [-22, 12], -0.16, [0.012, 0.01, 3]),
  flight(222, 965, 1050, 1.8, -52, [18, 22], 0.21, [-0.014, -0.008, -3.3]),
  flight(301, 1015, 1070, 1.2, 68, [-16, -20], -0.19, [0.01, 0.012, 2.6]),
]
const BACK_FLY = flight(47, 10, 970, 1.3, 40, [0, 0], 0.12)
const COVER_FLY = flight(172, 60, 1180, 1.15, -44, [0, 0], -0.12)

const smooth = (v: number) => {
  const x = clamp01(v)
  return x * x * x * (x * (x * 6 - 15) + 10)
}
// 1 while the cover lies open, 0 once it is shut: it lifts off slowly, falls, and is caught by the air under it
const coverAt = (ms: number) => Math.pow(1 - Math.pow(clamp01((ms - SHUT[0]) / (SHUT[1] - SHUT[0])), 1.7), 2.1)
// the camera drifts from the start, then swings overhead with the cover: 0 at an angle, 1 straight above
const cameraAt = (ms: number) => 0.16 * smooth((ms + 500) / 2700) + 0.84 * smooth((ms - 1050) / 1850)

function paperTimeline(root: HTMLElement, L: Layout) {
  const all: Animation[] = []
  const get = (sel: string) => root.querySelector<HTMLElement>(sel)
  // (endDelay: they all end together, so every one always reads the same time)
  const add = (el: Element | null, from: number, to: number, frames: Keyframe[], easing = "linear") => {
    if (!el) return
    const a = el.animate(frames, { delay: from, duration: to - from, endDelay: INTRO_MS - to, fill: "both", easing })
    a.pause()
    all.push(a)
  }
  // a curve worked out here becomes evenly spaced keyframes
  const trace = (el: Element | null, from: number, to: number, at: (ms: number) => Keyframe) => {
    const n = Math.ceil((to - from) / 30)
    add(el, from, to, Array.from({ length: n + 1 }, (_, i) => at(from + ((to - from) * i) / n)))
  }

  const lens = L.compact ? { p: 1100, x: 38, z: -9, s: 0.8 } : { p: 1500, x: 50, z: -15, s: 0.86 }
  const camera = (ms: number) => {
    const k = 1 - cameraAt(ms)
    return "perspective(" + lens.p + "px) rotateX(" + (lens.x * k).toFixed(3) + "deg) rotateZ(" + (lens.z * k).toFixed(3) + "deg) scale(" + (1 - (1 - lens.s) * k).toFixed(5) + ")"
  }
  trace(get(".ffl-rig"), 0, 2900, (ms) => ({ transform: camera(ms) }))

  /* How far out a flight starts: just off the screen, whatever its shape, as seen by the camera at that moment. So no
     sheet appears out of nowhere, and none spends its time travelling where nobody sees it. */
  const outside = (f: Flight, cx: number, cy: number, w: number, h: number) => {
    const m = new DOMMatrix(camera(f.at))
    const a = (f.dir * Math.PI) / 180
    const reach = (Math.hypot(w, h) / 2) * f.near
    for (let d = 100; d < 6000; d += 40) {
      const x = cx + Math.cos(a) * d - L.W / 2
      const y = cy + Math.sin(a) * d - L.cy
      let l = Infinity, r = -Infinity, t = Infinity, b = -Infinity, behind = false
      for (let i = 0; i < 8; i++) {
        const q = m.transformPoint(new DOMPoint(x + Math.cos((i * Math.PI) / 4) * reach, y + Math.sin((i * Math.PI) / 4) * reach))
        if (q.w <= 0.05) behind = true
        l = Math.min(l, q.x / q.w); r = Math.max(r, q.x / q.w)
        t = Math.min(t, q.y / q.w); b = Math.max(b, q.y / q.w)
      }
      if (behind || r < -L.W / 2 - 10 || l > L.W / 2 + 10 || b < -L.cy - 10 || t > L.H - L.cy + 10) return d
    }
    return 6000
  }
  // where a flight is at a moment: quick at first, then a long soft settle; it straightens up a little after it arrives
  const along = (f: Flight, dist: number, ms: number) => {
    const u = clamp01((ms - f.at) / f.ms)
    const left = Math.pow(1 - u, 3.3)
    const turn = Math.pow(1 - u, 2.7)
    const a = (f.dir * Math.PI) / 180
    const side = f.bow * dist * 4 * left * (1 - left)
    const off = 1 - smooth((ms - SQUARE[0]) / (SQUARE[1] - SQUARE[0]))
    return {
      x: Math.cos(a) * dist * left - Math.sin(a) * side + f.rest[0] * L.fw * off,
      y: Math.sin(a) * dist * left + Math.cos(a) * side + f.rest[1] * L.fh * off,
      r: f.spin * turn + f.rest[2] * off,
      s: 1 + (f.near - 1) * left,
      lean: turn,
    }
  }
  const px = (v: number) => v.toFixed(2) + "px"

  // the paper. r: the angle each one keeps
  const loose = [...root.querySelectorAll<HTMLElement>(".ffl-loose")]
  const kept = [...root.querySelectorAll<HTMLElement>(".ffl-paper:not(.ffl-loose)")]
  const pages = [
    ...loose.map((el) => ({ el, f: LOOSE[Number(el.dataset.i)].f, r: 0 })),
    ...kept.map((el, i) => ({ el, f: PAPER_FLY[i], r: PAPER[i].r })),
  ]
  // the open folder's place on the stage when the paper lands on it
  const bx = L.compact ? L.closed.x : L.W / 2 - SPINE * L.fw
  for (const { el, f, r } of pages) {
    // (it waits unseen: where it starts is off the screen by the time it sets off, not always before)
    if (f.at > 0) add(el, f.at - 1, f.at, [{ opacity: UNSEEN }, { opacity: 1 }])
    const dist = outside(f, bx + el.offsetLeft + el.offsetWidth / 2, L.closed.y + el.offsetTop + el.offsetHeight / 2, el.offsetWidth, el.offsetHeight)
    trace(el, f.at, SQUARE[1], (ms) => {
      const q = along(f, dist, ms)
      return {
        transform: "translate3d(" + px(q.x) + "," + px(q.y) + ",0) rotateX(" + (f.tilt[0] * q.lean).toFixed(2) + "deg) rotateY(" + (f.tilt[1] * q.lean).toFixed(2) + "deg) rotate(" + (q.r + r).toFixed(3) + "deg) scale(" + q.s.toFixed(4) + ")",
      }
    })
  }
  // the folder's own parts. paint() writes the cover's transform, so these use the separate properties
  const part = (f: Flight, cx: number, w: number, sels: string[]) => {
    const dist = outside(f, bx + cx, L.cy, w, L.fh)
    for (const sel of sels) {
      if (f.at > 0) add(get(sel), f.at - 1, f.at, [{ opacity: UNSEEN }, { opacity: 1 }])
      trace(get(sel), f.at, f.at + f.ms, (ms) => {
        const q = along(f, dist, ms)
        return { translate: px(q.x) + " " + px(q.y), rotate: q.r.toFixed(3) + "deg", scale: q.s.toFixed(4) }
      })
    }
  }
  part(BACK_FLY, L.fw / 2, L.fw, [".ffl-back", ".ffl-tab", ".ffl-spine"])
  part(COVER_FLY, L.fw * (SPINE - 0.5), L.fw, [".ffl-cover"])

  // the clip slides in over the table and snaps on; the folder gives a little
  const clip = get(".ffl-bclip")
  const from = (L.W - L.jaw.x) * 1.1 + L.bcW * 1.4
  add(clip, 2180, 2200, [{ opacity: UNSEEN }, { opacity: 1 }])
  add(clip, 2200, BITE, [
    { translate: px(from) + " " + px(L.fh * 0.16), rotate: "38deg", easing: "cubic-bezier(.2,.55,.55,.95)" },
    { translate: px(L.bcW * 0.7) + " " + px(L.fh * 0.014), rotate: "8deg", offset: 0.76, easing: "cubic-bezier(.4,.25,.8,.7)" },
    { translate: "0px 0px", rotate: "0deg" },
  ])
  add(get(".ffl-shell"), BITE, BITE + 260, [
    { translate: "0px 0px" },
    { translate: "-3px 0px", offset: 0.2, easing: "cubic-bezier(.3,0,.3,1)" },
    { translate: "0px 0px" },
  ])
  // one soft light crosses the cover
  const band = get(".ffl-band")
  add(band, 2560, 3180, [{ transform: "translateX(-85%)" }, { transform: "translateX(85%)" }], "cubic-bezier(.4,.1,.5,1)")
  add(band, 2560, 3180, [{ opacity: UNSEEN }, { opacity: 1, offset: 0.35 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }])
  add(get(".ffl-glow"), 0, 1200, [{ opacity: UNSEEN }, { opacity: 1 }], "ease-out")
  add(get(".ffl-hint"), 2700, INTRO_MS, [{ opacity: 0 }, { opacity: 1 }], "ease-out")
  return all
}

export function FrostedFolderLookbook({
  title = "File 01",
  subtitle = "Capsule wardrobe lookbook",
  line = "Studio archive · 2027",
  footer = "Handle with care",
  wordmark = "Folio",
  sheets,
  openLabel = "Open file",
  closeLabel = "Close file",
  tint = "#62c8d4",
  paper = "#f6f4ef",
  background = "#090a08",
  defaultOpen = false,
  open: openProp,
  onOpenChange,
  onSheetSelect,
  hiddenSheet = null,
  suspended = false,
  intro = false,
  onIntroEnd,
  height = "100svh",
  className,
  ref,
}: FrostedFolderLookbookProps) {
  const list = React.useMemo(() => (sheets || []).slice(0, 4), [sheets])
  const n = list.length
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, "")
  const [open, setOpen] = React.useState(defaultOpen)
  const [L, setL] = React.useState(null as Layout | null)

  const rootRef = React.useRef(null as HTMLDivElement | null)
  const shellRef = React.useRef(null as HTMLDivElement | null)
  const coverRef = React.useRef(null as HTMLDivElement | null)
  const faceRef = React.useRef(null as HTMLDivElement | null)
  const bclipRef = React.useRef(null as SVGSVGElement | null)
  const sheetRefs = React.useRef([] as (HTMLDivElement | null)[])
  const metalRefs = React.useRef([] as (SVGPathElement | null)[])
  const glossRef = React.useRef(null as SVGRectElement | null)
  const spotRef = React.useRef(null as HTMLDivElement | null)
  const glareRef = React.useRef(null as HTMLDivElement | null)
  // true from the first render until the opening animation has finished
  const [introOn, setIntroOn] = React.useState(intro && !defaultOpen)
  const m = React.useRef({
    // hold: the opening animation has the folder; the springs and the pointer wait until it is over
    hold: introOn,
    L: null as Layout | null, S: restState(n, defaultOpen), open: defaultOpen, raf: 0, last: 0, reduced: false,
    mx: 0, my: 0, tx: 0, ty: 0, vx: 0, vy: 0, hover: 0, lift: 0, vl: 0,
    rot: [] as number[], suspended: false, metal: "", gx: "0.0", shut: false, back: false, front: "",
    rect: null as DOMRect | null, flat: false, hidden: false,
  })
  m.current.suspended = suspended
  // touch screens and narrow windows (html.lite): the folder doesn't tilt and the light spot doesn't move
  const [flat, setFlat] = React.useState(isLite)
  m.current.flat = flat
  // how many prints have their picture drawn: none during the opening, then one more every few frames
  const [pics, setPics] = React.useState(introOn ? 0 : 4)
  const hintRef = React.useRef(null as HTMLButtonElement | null)
  const veilRef = React.useRef(null as HTMLDivElement | null)
  const btnRefs = React.useRef([] as (HTMLButtonElement | null)[])

  React.useImperativeHandle(
    ref,
    () => ({
      getSheet: (i: number) => {
        const el = btnRefs.current[i]
        const lay = m.current.L
        if (!el || !lay) return null
        return { el, rotate: m.current.rot[i] || 0, width: lay.pw, height: lay.ph }
      },
    }),
    [],
  )

  const introEnd = React.useRef(onIntroEnd)
  introEnd.current = onIntroEnd

  const paint = React.useCallback(() => {
    const s = m.current
    const lay = s.L
    const shell = shellRef.current
    const cover = coverRef.current
    if (!lay || !shell || !cover) return
    const P = pose(lay, s.S, s.lift)
    const amp = 10 - 7.5 * (P.angle / 180)
    /* Only transform and opacity are written per frame. The tilt turns the folder about the middle of the stage, which
       moves as the cover opens: rather than a new transform-origin each frame, the transform moves that point to the
       origin, turns, and moves it back (the same result; the shell's transform-origin stays 0 0). */
    shell.style.transform = s.flat
      ? "translate3d(" + P.bx.toFixed(2) + "px," + P.by.toFixed(2) + "px,0)"
      : "translate3d(" + (lay.W / 2).toFixed(2) + "px," + lay.cy.toFixed(2) + "px,0) rotateX(" + (-s.ty * amp).toFixed(3) + "deg) rotateY(" + (s.tx * amp).toFixed(3) + "deg) translate3d(" +
        (P.bx - lay.W / 2).toFixed(2) + "px," + (P.by - lay.cy).toFixed(2) + "px,0)"
    if (!s.flat) {
      // the light spot sits at (50 + 40tx)%, (38 + 34ty)% of the cover; its box is the cover's size, scaled 2x about its middle
      if (spotRef.current) spotRef.current.style.transform = "translate3d(" + (s.tx * 40).toFixed(2) + "%," + (-12 + s.ty * 34).toFixed(2) + "%,0) scale(2)"
      if (glareRef.current) glareRef.current.style.opacity = P.flash.toFixed(3)
    }
    cover.style.transform = "rotateY(" + (-P.angle).toFixed(2) + "deg)"
    // these two change once per swing, at edge-on (90deg), where neither shows: the cover's backing colour (the prints
    // behind it, or the table) and which is on top, the prints or the opened cover
    if (!P.front !== s.back) {
      s.back = !P.front
      if (s.back) cover.setAttribute("data-back", "")
      else cover.removeAttribute("data-back")
      // (during the opening the paper changes places with the cover at that moment too)
      rootRef.current?.toggleAttribute("data-over", s.back && s.hold)
    }
    // (two thresholds, so the little bounce as it closes doesn't change it back and forth)
    const shut = P.angle < (s.shut ? 12 : 3)
    if (shut !== s.shut) {
      s.shut = shut
      rootRef.current?.toggleAttribute("data-shut", shut)
    }
    const z = P.front ? "2" : "6"
    const restack = z !== s.front
    s.front = z
    if (faceRef.current) faceRef.current.style.opacity = P.front ? "1" : "0"
    for (let i = 0; i < P.prints.length; i++) {
      const el = sheetRefs.current[i]
      if (!el) continue
      const q = P.prints[i]
      s.rot[i] = q.r
      // inside the folder the prints sit deeper than the cover, so they slide a little against it as it tilts
      const deep = (1 - Math.max(0, Math.min(1, q.p))) * lay.fw * 0.007 * (1 + i * 0.2)
      // (the print's box reaches past the print, so its corner sits that much further up and left)
      el.style.transform =
        "translate3d(" + (q.x - lay.pw / 2 - PAD_X - P.bx - s.tx * deep).toFixed(2) + "px," + (q.y - lay.ph / 2 - PAD_TOP - P.by - s.ty * deep).toFixed(2) + "px,0) rotate(" + q.r.toFixed(3) + "deg)"
      if (restack) el.style.zIndex = z
    }
    // the clip lies on the table, not on the folder: take the folder's own travel back out
    const bc = bclipRef.current
    if (bc) bc.style.transform = "translate3d(" + (P.clip.x - lay.jaw.x - (P.bx - lay.closed.x)).toFixed(2) + "px," + (P.clip.y - lay.jaw.y).toFixed(2) + "px,0) rotate(" + P.clip.r.toFixed(2) + "deg)"
    /* the metal follows the light: the paper clip's gradient turns with the tilt (18deg at rest). The clip is drawn at
       five fixed angles; the copy below the current angle shows fully and the one above fades in over it by opacity.
       (Both only write when the tilt has changed them, so a still or flat folder does no work here.) */
    const ga = Math.max(CLIP_ANGLES[0], Math.min(CLIP_ANGLES[4], 18 + s.tx * 50 + s.ty * 24))
    let k = 0
    while (k < 3 && ga >= CLIP_ANGLES[k + 1]) k++
    const t = (ga - CLIP_ANGLES[k]) / (CLIP_ANGLES[k + 1] - CLIP_ANGLES[k])
    const metal = k + ":" + t.toFixed(2)
    if (metal !== s.metal) {
      s.metal = metal
      for (let j = 0; j < 5; j++) {
        const el = metalRefs.current[j]
        if (el) el.style.opacity = j === k ? "1" : j === k + 1 ? t.toFixed(2) : "0"
      }
    }
    const gx = (s.tx * 9).toFixed(1)
    if (glossRef.current && gx !== s.gx) {
      s.gx = gx
      glossRef.current.style.transform = "translateX(" + gx + "px)"
    }
  }, [])

  const kick = React.useCallback(() => {
    const s = m.current
    // nothing runs while the tab is hidden or the folder is off screen; it picks up where it was when it shows again
    if (s.raf || s.hidden || s.hold) return
    s.last = 0
    rootRef.current?.setAttribute("data-moving", "")
    const tick = () => {
      if (s.hidden) {
        s.raf = 0
        rootRef.current?.removeAttribute("data-moving")
        return
      }
      const now = performance.now()
      const dt = s.last ? Math.min(100, now - s.last) : 16
      s.last = now
      let still = true
      if (s.reduced) {
        s.S = restState(s.S.prints.length, s.open)
        s.tx = s.ty = s.vx = s.vy = s.lift = s.vl = 0
      } else {
        still = step(s.S, s.open, dt)
        // tilt and lift ride on springs too, so the folder has some weight when the pointer moves (not on phones)
        let left = s.flat ? 0 : dt / 1000
        if (s.flat) s.mx = s.my = s.tx = s.ty = s.vx = s.vy = s.hover = s.lift = s.vl = 0
        while (left > 1e-6) {
          const h = Math.min(left, 0.008)
          left -= h
          s.vx += ((s.mx - s.tx) * 70 - s.vx * 11.5) * h
          s.tx += s.vx * h
          s.vy += ((s.my - s.ty) * 70 - s.vy * 11.5) * h
          s.ty += s.vy * h
          s.vl += ((s.hover - s.lift) * 150 - s.vl * 14) * h
          s.lift += s.vl * h
        }
        if (Math.abs(s.mx - s.tx) > 0.002 || Math.abs(s.my - s.ty) > 0.002 || Math.abs(s.vx) > 0.01 || Math.abs(s.vy) > 0.01) still = false
        if (Math.abs(s.hover - s.lift) > 0.003 || Math.abs(s.vl) > 0.01) still = false
      }
      paint()
      s.raf = still ? 0 : requestAnimationFrame(tick)
      if (still) rootRef.current?.removeAttribute("data-moving")
    }
    s.raf = requestAnimationFrame(tick)
  }, [paint])

  React.useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    m.current.reduced = mq.matches
    const onMq = () => {
      m.current.reduced = mq.matches
      kick()
    }
    mq.addEventListener("change", onMq)
    // index.html keeps html.lite up to date and says so with a "litechange" event
    const onLite = () => {
      const lite = isLite()
      if (lite === m.current.flat) return
      m.current.flat = lite
      setFlat(lite)
      kick()
    }
    window.addEventListener("litechange", onLite)
    onLite()
    // pause when the tab is hidden or the folder is scrolled away, and carry on when it's back
    let offscreen = false
    const onShow = () => {
      const hidden = document.hidden || offscreen
      if (hidden === m.current.hidden) return
      m.current.hidden = hidden
      if (!hidden) kick()
    }
    document.addEventListener("visibilitychange", onShow)
    const io = new IntersectionObserver((entries) => {
      offscreen = !entries[entries.length - 1].isIntersecting
      onShow()
    })
    io.observe(el)
    // the pointer maths needs the stage's place on screen: it's read on resize and when the pointer comes in, not per move
    const measure = () => {
      m.current.rect = el.getBoundingClientRect()
    }
    el.addEventListener("pointerenter", measure, { passive: true })
    const ro = new ResizeObserver((entries) => {
      measure()
      const r = entries[0].contentRect
      if (r.width < 10 || r.height < 10) return
      const lay = layoutFor(r.width, r.height, n)
      m.current.L = lay
      if (m.current.S.prints.length !== n) m.current.S = restState(n, m.current.open)
      setL(lay)
    })
    ro.observe(el)
    return () => {
      ro.disconnect()
      io.disconnect()
      el.removeEventListener("pointerenter", measure)
      document.removeEventListener("visibilitychange", onShow)
      window.removeEventListener("litechange", onLite)
      mq.removeEventListener("change", onMq)
      cancelAnimationFrame(m.current.raf)
      m.current.raf = 0
    }
  }, [n, kick])

  React.useLayoutEffect(() => {
    paint()
  }, [L, paint])

  // ---- the opening animation (see paperTimeline)
  const [ready, setReady] = React.useState(false) // the folder's own images are in, and the tab has been visible
  const clock = React.useRef({ all: [] as Animation[], time: 0, playing: false, leaving: false })
  // puts the folder where the clock says: the cover is the one part paint() moves
  const drive = React.useCallback((ms: number) => {
    const s = m.current
    const cover = coverAt(ms)
    if (cover === s.S.cover) return
    s.S = { ...restState(s.S.prints.length, false), cover }
    paint()
  }, [paint])
  // hands the closed folder over to the springs. fade: it comes out of the dark, when the opening was cut short
  const endIntro = React.useCallback((fade = 0) => {
    const s = m.current
    if (!s.hold) return
    drive(INTRO_MS)
    s.hold = false
    rootRef.current?.removeAttribute("data-over")
    if (fade && !s.reduced) {
      const parts = rootRef.current?.querySelectorAll(".ffl-rig,.ffl-hint,.ffl-glow") || []
      for (const el of parts) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: fade, easing: "ease-out" })
    }
    setIntroOn(false)
    introEnd.current?.()
    kick()
  }, [drive, kick])
  // a press, key or scroll: straight to the closed folder, within 0.3 s
  const finishIntro = React.useCallback(() => {
    const t = clock.current
    if (t.leaving) return
    t.leaving = true
    const ms = Number(t.all[0]?.currentTime) || 0
    const veil = veilRef.current
    if (!t.playing || !veil) return endIntro(200)
    // the cover is nearly shut: the rest plays quickly. Any earlier, the table goes dark for a moment and the folder is there
    if (ms > 2250) {
      for (const a of t.all) a.updatePlaybackRate((INTRO_MS - ms) / 200)
      return
    }
    veil.style.display = ""
    veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 70, easing: "ease-in", fill: "forwards" }).onfinish = () => endIntro(150)
  }, [endIntro])
  React.useEffect(() => {
    if (!introOn) return
    let off = false
    let loaded = false
    const check = () => {
      if (!off && loaded && !document.hidden) setReady(true)
    }
    const image = (src: string) => {
      const im = new Image()
      im.src = src
      return im.decode().catch(() => null)
    }
    const own = [GRAIN, ...[SHADOW.pclipCompact, SHADOW.bclipCompact, SHADOW.pclipWide, SHADOW.bclipWide].map((b) => b.href)]
    // something that is stuck doesn't hold the page back for long
    void Promise.race([Promise.all(own.map(image)), new Promise((f) => window.setTimeout(f, 800))]).then(() => {
      loaded = true
      check()
    })
    const onVisible = () => {
      check()
      if (clock.current.playing) for (const a of clock.current.all) {
        if (a.playState === "finished") continue
        if (document.hidden) a.pause()
        else a.play()
      }
    }
    document.addEventListener("visibilitychange", onVisible)
    const onSkip = (e: Event) => {
      // the press that ends it does only that: its click (or a double click) must not also open the folder
      if (e.type !== "wheel") {
        const eat = (c: Event) => {
          c.stopPropagation()
          c.preventDefault()
        }
        const up = e.type === "keydown" ? "keyup" : "pointerup"
        const done = () => {
          window.removeEventListener(up, done, true)
          window.removeEventListener("pointercancel", done, true)
          window.setTimeout(() => window.removeEventListener("click", eat, true), 300)
        }
        window.addEventListener("click", eat, true)
        window.addEventListener(up, done, true)
        window.addEventListener("pointercancel", done, true)
      }
      finishIntro()
    }
    const opts = { capture: true, passive: true }
    const skips = ["pointerdown", "keydown", "wheel"] as const
    for (const k of skips) window.addEventListener(k, onSkip, opts)
    return () => {
      off = true
      document.removeEventListener("visibilitychange", onVisible)
      for (const k of skips) window.removeEventListener(k, onSkip, opts)
    }
  }, [introOn, finishIntro])
  // builds the timeline; a resize in the middle builds it again for the new layout and carries on from the same moment
  React.useLayoutEffect(() => {
    const root = rootRef.current
    if (!introOn || !ready || !L || !root) return
    const t = clock.current
    let raf = 0
    if (m.current.reduced) {
      // reduced motion: the closed folder fades in
      t.all = Array.from(root.querySelectorAll(".ffl-rig,.ffl-hint,.ffl-glow"), (el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: "both" }))
      if (veilRef.current) veilRef.current.style.display = "none"
      t.all[0].onfinish = () => endIntro()
    } else {
      t.all = paperTimeline(root, L)
      const seek = (ms: number) => {
        for (const a of t.all) a.currentTime = ms
        drive(ms)
      }
      const follow = () => {
        drive(Number(t.all[0].currentTime))
        raf = requestAnimationFrame(follow)
      }
      const play = () => {
        t.playing = true
        if (veilRef.current && !t.leaving) veilRef.current.style.display = "none"
        seek(t.time)
        for (const a of t.all) {
          a.playbackRate = m.current.flat ? LITE_RATE : 1
          if (!document.hidden) a.play()
        }
        follow()
      }
      t.all[0].onfinish = () => endIntro()
      if (t.playing) play()
      else {
        // the rehearsal: a frame for each moment, then it waits until the frames come quickly again
        const from = performance.now()
        let i = 0
        let last = from
        let quick = 0
        const next = () => {
          const now = performance.now()
          quick = i > REHEARSE.length && now - last < 25 ? quick + 1 : 0
          last = now
          if (quick >= 2 || now - from > REHEARSE_MAX) return play()
          if (i < REHEARSE.length) seek(REHEARSE[i])
          i++
          raf = requestAnimationFrame(next)
        }
        next()
      }
    }
    return () => {
      cancelAnimationFrame(raf)
      if (t.playing) t.time = Number(t.all[0].currentTime) || 0
      for (const a of t.all) {
        a.onfinish = null
        a.cancel()
      }
      t.all = []
    }
  }, [introOn, ready, L, flat, drive, endIntro])
  // the browser keeps the slightly softer lettering it drew while the cover was turning: have it drawn afresh, in place
  const played = React.useRef(introOn)
  React.useLayoutEffect(() => {
    const face = faceRef.current
    if (introOn || !played.current || !face) return
    played.current = false
    face.style.display = "none"
    void face.offsetWidth
    face.style.display = ""
  }, [introOn])
  // the prints' pictures, one by one once the folder is resting (all at once if it is opened first)
  React.useEffect(() => {
    if (pics >= 4 || introOn) return
    if (open) return setPics(4)
    let raf = 0
    let frames = 0
    const next = () => {
      if (++frames < 4) raf = requestAnimationFrame(next)
      else setPics((k) => k + 1)
    }
    raf = requestAnimationFrame(next)
    return () => cancelAnimationFrame(raf)
  }, [pics, introOn, open])
  // opened some other way (a #hash link): no opening over an open folder
  React.useEffect(() => {
    if (introOn && open) endIntro(300)
  }, [introOn, open, endIntro])

  const toggle = React.useCallback(
    (next?: boolean) => {
      const s = m.current
      const to = next === undefined ? !s.open : next
      if (to === s.open) return
      s.open = to
      if (to) s.hover = 0
      // the prints are about to be hidden: keyboard focus on one goes to the hint, where it can be seen
      else if (shellRef.current?.contains(document.activeElement)) hintRef.current?.focus({ preventScroll: true })
      setOpen(to)
      if (onOpenChange) onOpenChange(to)
      kick()
    },
    [kick, onOpenChange],
  )

  // the page can drive the folder (e.g. a #hash link opens it)
  React.useEffect(() => {
    if (openProp !== undefined) toggle(openProp)
  }, [openProp, toggle])

  // a dialog on top: settle the tilt and stop listening to the pointer
  React.useEffect(() => {
    if (!suspended) return
    const s = m.current
    s.mx = s.my = 0
    s.hover = 0
    kick()
  }, [suspended, kick])

  // Escape closes it wherever the focus is
  React.useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !m.current.suspended) toggle(false)
    }
    document.addEventListener("keydown", onKey, { passive: true })
    return () => document.removeEventListener("keydown", onKey)
  }, [open, toggle])

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = m.current
    if (e.pointerType !== "mouse" || s.reduced || s.suspended) return
    const r = s.rect || (s.rect = e.currentTarget.getBoundingClientRect())
    s.mx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1))
    s.my = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1))
    kick()
  }
  const onPointerLeave = () => {
    const s = m.current
    s.mx = s.my = 0
    s.hover = 0
    kick()
  }
  const onHover = (v: number) => (e: React.PointerEvent) => {
    const s = m.current
    if (e.pointerType !== "mouse" || s.reduced || s.suspended) return
    s.hover = s.open ? 0 : v
    kick()
  }

  const fw = L ? L.fw : 0
  const fh = L ? L.fh : 0
  const pw = L ? L.pw : 0
  const vars = {
    "--ffl-bg": background,
    "--ffl-tint": tint,
    "--ffl-paper": paper,
    "--ffl-t": (L ? Math.max(11, Math.min(19, fw * 0.031)) : 12).toFixed(2) + "px",
    "--ffl-s": (L ? Math.max(7, Math.min(10.5, fw * 0.0165)) : 8).toFixed(2) + "px",
    "--ffl-c": (L ? Math.max(9.5, Math.min(13, pw * 0.056)) : 11).toFixed(2) + "px",
    "--ffl-m": (L ? Math.max(6, Math.round(pw * 0.05)) : 8) + "px",
  } as React.CSSProperties
  const pcH = fh * 0.17
  const bcW = L ? L.bcW : 0

  return (
    <div
      ref={rootRef}
      className={"ffl-root" + (open ? " ffl-open" : "") + (L && L.compact ? " ffl-compact" : "") + (introOn ? " ffl-intro" : "") + (className ? " " + className : "")}
      style={{ ...vars, height, minHeight: height }}
      onPointerMove={flat ? undefined : onPointerMove}
      onPointerLeave={flat ? undefined : onPointerLeave}
    >
      <style dangerouslySetInnerHTML={{ __html: STYLE }} />
      <div className="ffl-glow" aria-hidden="true" />
      <div className="ffl-rig" style={{ visibility: L ? "visible" : "hidden" }}>
        <div
          ref={shellRef}
          className="ffl-shell"
          style={{ width: fw, height: fh }}
          onClick={() => toggle()}
          onPointerEnter={flat ? undefined : onHover(1)}
          onPointerLeave={flat ? undefined : onHover(0)}
        >
          <div className="ffl-back" aria-hidden="true" />
          {/* (this and the spine turn about the folder's middle, with the back, when it flies in) */}
          {L && !L.compact ? <div className="ffl-tab" aria-hidden="true" style={{ transformOrigin: (1 - fw / 2).toFixed(1) + "px " + (-0.02 * fh).toFixed(1) + "px" }} /> : null}
          {introOn && L
            ? LOOSE.map((k, i) =>
                flat && !k.lite ? null : (
                  <div
                    key={"loose" + i}
                    data-i={i}
                    className={"ffl-paper ffl-loose ffl-t" + k.tone + (k.ruled ? " ffl-ruled" : "")}
                    aria-hidden="true"
                    style={{ left: "13.5%", top: "5%", width: "84%", height: "90%" }}
                  />
                ),
              )
            : null}
          {PAPER.map((k, i) => (
            <div
              key={i}
              className={"ffl-paper" + (i === PAPER.length - 1 ? " ffl-ruled" : "")}
              aria-hidden="true"
              style={{
                left: ((0.5 + k.dx - k.w / 2) * 100).toFixed(2) + "%",
                top: ((0.5 + k.dy - k.h / 2) * 100).toFixed(2) + "%",
                width: (k.w * 100).toFixed(2) + "%",
                height: (k.h * 100).toFixed(2) + "%",
                transform: "rotate(" + k.r + "deg)",
              }}
            />
          ))}
          {list.map((sh, i) => (
            <div
              key={i}
              ref={(el) => {
                sheetRefs.current[i] = el
              }}
              className={"ffl-sheet ffl-s" + i + (hiddenSheet === i ? " ffl-gone" : "")}
              // the box is taller below the print than above, so it turns about the print's centre, not its own
              style={{
                width: pw + PAD_X * 2,
                height: (L ? L.ph : 0) + PAD_TOP + PAD_BOTTOM,
                transformOrigin: PAD_X + pw / 2 + "px " + (PAD_TOP + (L ? L.ph : 0) / 2) + "px",
              }}
              aria-hidden={!open}
              onClick={(e) => {
                if (m.current.open) e.stopPropagation()
              }}
            >
              <button
                type="button"
                ref={(el) => {
                  btnRefs.current[i] = el
                }}
                className="ffl-in"
                tabIndex={open ? 0 : -1}
                aria-label={(sh.code ? sh.code + ": " : "") + sh.title + (sh.detail ? ". " + sh.detail : "")}
                aria-haspopup="dialog"
                onClick={(e) => {
                  if (!m.current.open) return
                  e.stopPropagation()
                  if (onSheetSelect) onSheetSelect(i)
                }}
              >
                <span className="ffl-photo" style={{ display: "block" }}>
                  {sh.preview ? (
                    <span className="ffl-pv" role="img" aria-label={sh.alt || sh.title} style={i < pics ? undefined : { visibility: "hidden" }}>
                      {sh.preview}
                    </span>
                  ) : sh.image ? (
                    <img src={sh.image} alt={sh.alt || sh.title} width={502} height={759} decoding="async" draggable={false} style={{ maxWidth: "none" }} />
                  ) : null}
                </span>
                <span className="ffl-cap">
                  <span className="ffl-name">{sh.title}</span>
                  {sh.code ? <span className="ffl-code">{sh.code}</span> : <span />}
                  {sh.detail ? <span className="ffl-det">{sh.detail}</span> : null}
                </span>
              </button>
            </div>
          ))}
          <div ref={coverRef} className="ffl-cover" style={{ left: SPINE * 100 + "%", transformOrigin: "0 50%" }}>
            {flat ? null : (
              <div className="ffl-sheen" aria-hidden="true">
                <div ref={spotRef} className="ffl-spot" />
                <div ref={glareRef} className="ffl-glare" />
              </div>
            )}
            {introOn ? <div className="ffl-light" aria-hidden="true"><div className="ffl-band" /></div> : null}
            <div ref={faceRef} className="ffl-face">
              <div className="ffl-head">
                <h2 className="ffl-title">{title}</h2>
                {subtitle ? <p>{subtitle}</p> : null}
                {line ? <p className="ffl-line">{line}</p> : null}
              </div>
              <div className="ffl-foot">
                {footer ? <p>{footer}</p> : <span />}
                {wordmark ? (
                  <svg className="ffl-mark" viewBox="0 0 300 84" role="img" aria-label={wordmark}>
                    <defs>
                      <linearGradient id={uid + "c"} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#ffffff" />
                        <stop offset=".42" stopColor="#a9c3ca" />
                        <stop offset=".56" stopColor="#f4fdff" />
                        <stop offset="1" stopColor="#7fa3ad" />
                      </linearGradient>
                    </defs>
                    {/* chrome lettering: a gradient stroke (it used to run through a live liquid-metal SVG filter) */}
                    <text
                      x="150" y="60" textAnchor="middle" textLength="270" lengthAdjust="spacingAndGlyphs"
                      fontFamily="'Arial Black','Helvetica Neue',Impact,system-ui,sans-serif" fontWeight="900" fontStyle="italic" fontSize="60"
                      fill="none" stroke={"url(#" + uid + "c)"} strokeWidth="4.6" strokeLinejoin="round"
                    >
                      {wordmark}
                    </text>
                  </svg>
                ) : null}
              </div>
              <svg className="ffl-pclip" viewBox="0 0 24 94" width={pcH * (24 / 94)} height={pcH} style={{ top: -pcH * 0.13 }} aria-hidden="true">
                <defs>
                  {CLIP_ANGLES.map((a, j) => (
                    <linearGradient key={j} id={uid + "p" + j} x1="0" y1="0" x2="1" y2="0" gradientTransform={"rotate(" + a + " .5 .5)"}>
                      <stop offset="0" stopColor="#8fa1a6" />
                      <stop offset=".3" stopColor="#f6fbfc" />
                      <stop offset=".5" stopColor="#7c8d92" />
                      <stop offset=".72" stopColor="#eef6f7" />
                      <stop offset="1" stopColor="#6d7d82" />
                    </linearGradient>
                  ))}
                </defs>
                <BakedImage b={L && L.compact ? SHADOW.pclipCompact : SHADOW.pclipWide} />
                {CLIP_ANGLES.map((a, j) => (
                  <path
                    key={j}
                    ref={(el) => {
                      metalRefs.current[j] = el
                    }}
                    d="M9 26V72a4.5 4.5 0 0 0 9 0V12a8 8 0 0 0-16 0V80a10 10 0 0 0 20 0V30"
                    fill="none"
                    stroke={"url(#" + uid + "p" + j + ")"}
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    style={{ opacity: a === 18 ? 1 : 0 }}
                  />
                ))}
              </svg>
            </div>
          </div>
          <div className="ffl-spine" style={{ width: SPINE * 100 + "%", transformOrigin: fw / 2 + "px 50%" }} aria-hidden="true" />
          <svg
            ref={bclipRef}
            className="ffl-bclip"
            viewBox="0 0 120 64"
            width={bcW}
            height={bcW * (64 / 120)}
            style={{ marginLeft: fw - bcW * (104 / 120), marginTop: fh * 0.415 - bcW * (32 / 120), transformOrigin: "80% 50%" }}
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={uid + "w"} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#f3f8f9" />
                <stop offset=".5" stopColor="#8b9a9f" />
                <stop offset="1" stopColor="#dfe9eb" />
              </linearGradient>
              <linearGradient id={uid + "b"} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#2c3134" />
                <stop offset=".35" stopColor="#0c0e0f" />
                <stop offset="1" stopColor="#1b1f21" />
              </linearGradient>
              <linearGradient id={uid + "g"} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
                <stop offset=".5" stopColor="#ffffff" stopOpacity=".5" />
                <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
              <clipPath id={uid + "k"}>
                <path d="M76 5h30a5 5 0 0 1 5 5v44a5 5 0 0 1-5 5H76z" />
              </clipPath>
            </defs>
            <BakedImage b={L && L.compact ? SHADOW.bclipCompact : SHADOW.bclipWide} />
            <path d="M80 15C60 19 46 27 31 23.5a9 9 0 1 0 0 17C46 37 60 45 80 49" fill="none" stroke={"url(#" + uid + "w)"} strokeWidth="2.6" strokeLinecap="round" />
            <path d="M76 5h30a5 5 0 0 1 5 5v44a5 5 0 0 1-5 5H76z" fill={"url(#" + uid + "b)"} />
            <g clipPath={"url(#" + uid + "k)"}>
              <rect ref={glossRef} x="86" y="5" width="9" height="54" fill={"url(#" + uid + "g)"} />
            </g>
            <path d="M76 5v54" stroke="#3b4246" strokeWidth="1.4" />
          </svg>
        </div>
      </div>
      <button ref={hintRef} type="button" className="ffl-hint" style={{ bottom: L ? L.vp : 18, height: HINT_H }} aria-expanded={open} onClick={() => toggle()}>
        <i aria-hidden="true" />
        {open ? closeLabel : openLabel}
      </button>
      {introOn ? <div ref={veilRef} className="ffl-veil" aria-hidden="true" /> : null}
    </div>
  )
}

export default FrostedFolderLookbook
