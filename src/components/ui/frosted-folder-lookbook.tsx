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
  /** Cover headline; a line break in it starts a new line. */
  title?: string
  /** One supporting line under it. */
  subtitle?: string
  /** Optional third cover line, e.g. a place and a year. */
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
  /** the opening animation finished or was skipped */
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
const HINT_H = 26 // the room the layout keeps for the hint
const HINT_HIT = 44 // its hit area, centred on that room
const CLOSED_SCALE = 1.1 // wide stages: the closed folder is shown this much larger than the open one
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
  const zoom = compact ? 1 : CLOSED_SCALE
  return { W, H, compact, zoom, g, vp, cy, fw, fh, closed, pw, ph, gap, cards, n, bcW, jaw, rest, via }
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
  // closed, the folder is shown larger; it eases to its open size as the cover turns, with no speed at either end
  const c = clamp01(S.cover)
  const scale = L.zoom + (1 - L.zoom) * c * c * (3 - 2 * c)
  return {
    bx,
    by,
    scale,
    angle,
    // the cover is edge-on at 90deg: its printed face and the print order change there, where neither shows
    front: angle < 90,
    // glare as the plastic swings through the light
    flash: Math.sin((angle * Math.PI) / 180) * 0.2,
    // a hover loosens the clip a little, the way it will turn when it comes off
    clip: { x: jx, y: jy, r: L.rest.r * u + (L.rest.r < 0 ? -1 : 1) * 2.5 * lift * (1 - clamp01(u * 3)) },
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
  ".ffl-paper{position:absolute;z-index:1;border-radius:2px;background:linear-gradient(180deg,#e2ebef,#d3dfe5);box-shadow:0 0 0 1px rgba(10,40,50,.12),0 6px 16px -8px rgba(0,0,0,.5)}" +
  ".ffl-ruled:after{content:'';position:absolute;inset:9% 11% 12%;background:repeating-linear-gradient(180deg,transparent 0 3.2%,rgba(30,70,84,.11) 3.2% 3.5%)}" +
  /* a print's box reaches past the print (PAD_X, PAD_TOP, PAD_BOTTOM), so its shadow (and the hover lift's bigger one)
     stays inside it: the box can then contain its own paint, and a moving print repaints nothing but itself. The
     margin lets the pointer through to what is underneath. */
  ".ffl-sheet{position:absolute;left:0;top:0;z-index:2;contain:layout paint;isolation:isolate;pointer-events:none}" +
  ".ffl-sheet>.ffl-in{left:" + PAD_X + "px;top:" + PAD_TOP + "px;width:calc(100% - " + PAD_X * 2 + "px);height:calc(100% - " + (PAD_TOP + PAD_BOTTOM) + "px);pointer-events:auto}" +
  // own GPU layers for the moving parts, but only while they move: at rest the text keeps its normal (sharper) rendering
  "[data-moving] .ffl-shell,[data-moving] .ffl-sheet,[data-moving] .ffl-cover,[data-moving] .ffl-bclip,[data-moving] .ffl-spot{will-change:transform}" +
  "[data-moving] .ffl-glare{will-change:opacity}" +
  ".ffl-in{position:absolute;inset:0;display:flex;flex-direction:column;padding:var(--ffl-m);background:var(--ffl-paper);border-radius:2px;box-shadow:0 0 0 1px rgba(10,40,50,.16),0 10px 24px -10px rgba(0,0,0,.62);transition:transform .38s cubic-bezier(.2,.8,.2,1),box-shadow .38s}" +
  ".ffl-photo{position:relative;flex:1 1 0;min-height:0;overflow:hidden;contain:paint;background:#0c2a33}" +
  ".ffl-photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}" +
  ".ffl-cap{flex:none;display:grid;grid-template-columns:1fr auto;column-gap:8px;row-gap:3px;align-items:baseline;padding-top:var(--ffl-m);color:#10242b;font-size:var(--ffl-c);line-height:1.25}" +
  ".ffl-name{font-weight:600;letter-spacing:-.005em;white-space:nowrap}" +
  ".ffl-code{font-size:.78em;letter-spacing:.16em;text-transform:uppercase;color:#5d7077;white-space:nowrap}" +
  ".ffl-det{grid-column:1 / -1;font-size:.86em;color:#5d7077;white-space:nowrap}" +
    ".ffl-open .ffl-sheet:hover .ffl-in{transform:translateY(-8px);box-shadow:0 0 0 1px rgba(10,40,50,.14),0 26px 44px -14px rgba(0,0,0,.7)}" +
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
  // the lettering: lower left, well under the binder clip's jaw. COVER_FONT is in index.css
  ".ffl-head,.ffl-foot,.ffl-hint{font-family:COVER_FONT;font-weight:500;font-stretch:100%}" +
  ".ffl-head{position:absolute;left:13.5%;right:0;bottom:14.5%;font-size:var(--ffl-s);line-height:1.3;color:rgba(223,243,246,.9)}" +
  ".ffl-title{margin:0 0 .28em -.035em;font-size:var(--ffl-t);font-weight:500;font-stretch:112.5%;letter-spacing:-.02em;line-height:.95;white-space:pre-line;color:#f1fbfc}" +
  ".ffl-head p{margin:0}" +
  ".ffl-foot{position:absolute;left:13.5%;right:8%;bottom:6.5%;display:flex;align-items:center;justify-content:space-between;gap:6%}" +
  ".ffl-foot p{margin:0;flex:none;font-size:var(--ffl-f);line-height:1;color:#fff}" +
  ".ffl-mark{flex:0 1 54%;min-width:0;height:auto;display:block;overflow:visible}" +
  ".ffl-spine{position:absolute;z-index:4;left:0;top:0;bottom:0;border-radius:3px 0 0 3px;pointer-events:none;background:linear-gradient(90deg,rgba(246,252,252,.92),rgba(196,232,236,.62) 30%,rgba(238,249,250,.74) 34%,rgba(160,216,223,.5) 63%,rgba(230,247,249,.6) 67%,rgba(120,196,206,.36));box-shadow:inset 1px 0 0 rgba(250,254,254,.8),-10px 0 26px -12px rgba(190,236,241,.4)}" +
  // the clips' shadows are pre-blurred images inside each clip's SVG (SHADOW in assets/baked), so they move with it
  ".ffl-pclip{position:absolute;left:5.6%;overflow:visible;pointer-events:none}" +
  ".ffl-bclip{position:absolute;z-index:9;left:0;top:0;overflow:visible;pointer-events:none}" +
  ".ffl-hint{position:absolute;left:0;right:0;margin:0 auto;width:max-content;display:flex;align-items:center;gap:.6em;padding:0 16px;border:0;background:none;cursor:pointer;color:rgba(223,243,246,.8);font-size:14px;line-height:1;border-radius:999px;transition:color .25s}" +
  ".ffl-hint:hover{color:#f1fbfc}" +
  ".ffl-hint:focus-visible{outline:1px solid color-mix(in srgb,var(--ffl-tint) 80%,#fff);outline-offset:2px}" +
  ".ffl-hint i{display:block;width:5px;height:5px;border-radius:50%;background:var(--ffl-tint);box-shadow:0 0 10px var(--ffl-tint)}" +
  "button.ffl-in{margin:0;border:0;width:100%;height:100%;text-align:left;font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}" +
  ".ffl-open button.ffl-in:focus-visible{outline:2px solid var(--ffl-tint);outline-offset:3px;transform:translateY(-8px)}" +
  ".ffl-photo>.ffl-pv{position:absolute;inset:0}" +
  ".ffl-sheet.ffl-gone{visibility:hidden}" +
  ".ffl-root.ffl-compact .ffl-cap{grid-template-columns:1fr}.ffl-root.ffl-compact .ffl-code{grid-row:1;font-size:.72em}.ffl-root.ffl-compact .ffl-name,.ffl-root.ffl-compact .ffl-det{white-space:normal}" +
  /* Opening animation: playIntro() runs it. Until it starts, and wherever it isn't animating yet, these hide the scene.
     Everything it animates ends at its resting look, so removing the class changes nothing. */
  ".ffl-intro .ffl-rig,.ffl-intro .ffl-hint,.ffl-intro .ffl-glow{opacity:0}" +
  ".ffl-intro .ffl-rig{transform-origin:50% var(--ffl-cy)}" +
  // every moving part keeps the picture the browser drew of it, instead of being drawn again whenever its size changes
  ".ffl-intro .ffl-rig,.ffl-intro .ffl-shell,.ffl-intro .ffl-paper,.ffl-intro .ffl-sheet,.ffl-intro .ffl-bclip,.ffl-intro .ffl-spine,.ffl-intro .ffl-cover,.ffl-intro .ffl-title,.ffl-big,.ffl-big>span>span{will-change:transform}" +
  ".ffl-intro .ffl-glow,.ffl-intro .ffl-band,.ffl-drop{will-change:transform,opacity}" +
  // the name, laid out large and scaled down onto the cover. Each line slides up inside its own clipping box, which
  // reaches past the line so the j's tail and the A's foot aren't cut
  ".ffl-big{position:absolute;left:0;top:0;display:flex;flex-direction:column;opacity:0;pointer-events:none;transform-origin:0 0;font-family:COVER_FONT;font-weight:500;font-stretch:112.5%;letter-spacing:-.02em;line-height:.95;white-space:nowrap;color:#f1fbfc}" +
  ".ffl-big>span{display:block;overflow:hidden;padding:.06em .1em .24em;margin:-.06em -.1em -.24em}" +
  ".ffl-big>span>span{display:block}" +
  // the falling folder's shadow on the table (a gradient, so there is nothing to blur)
  ".ffl-drop{position:absolute;opacity:0;pointer-events:none;background:radial-gradient(50% 50% at 50% 50%,rgba(0,0,0,.9) 45%,rgba(0,0,0,.45) 72%,transparent)}" +
  ".ffl-veil{position:absolute;inset:0;background:var(--ffl-bg);opacity:.999;pointer-events:none}" +
  ".ffl-band{position:absolute;inset:0;opacity:0;background:linear-gradient(105deg,transparent 28%,rgba(226,252,255,.34) 50%,transparent 72%)}" +
  "@media (prefers-reduced-motion:reduce){.ffl-in,.ffl-hint{transition:none}.ffl-open .ffl-sheet:hover .ffl-in,.ffl-open button.ffl-in:focus-visible{transform:none}}"

/* The old grain was white fractal noise at .55 alpha, at .11 opacity in overlay blend. Over the dark cover (about 10%
   grey) overlay brightens by about value x alpha, where a plain layer adds alpha x (1 - value): the same average lift
   comes from about a ninth of the opacity. */
const GRAIN_OPACITY = ".012"
const COVER_FONT = "'Archivo Cover','Archivo Cover Fallback',ui-sans-serif,system-ui,sans-serif"
const STYLE = CSS.replaceAll("COVER_FONT", COVER_FONT).replace("GRAIN_URL", GRAIN).replace("GRAIN_OPACITY", GRAIN_OPACITY)

/* The opening, "the name lands": the name rises on the dark stage, the closed folder comes down beneath it, the name
   becomes the cover's lettering on the frame the folder touches the table, its papers slide out a little late, the clip
   bites, a light crosses the cover and the prints peek out.
   Every animation starts at the same moment and carries its own delay, so they are one timeline in ms: they can be
   paused, sped up or moved to any time together. Only transform, translate, rotate, scale and opacity move, and never the
   transform paint() writes. */
const LAND = 1200 // the folder touches the table and the name becomes the cover's
const BITE = 1590 // the clip closes on the folder
const INTRO_MS = 2400
const LITE_RATE = 4 / 3 // touch screens and narrow windows play it in 1.8 s
/* The first time a browser draws the folder it needs up to half a second to prepare it for the graphics card, which would
   freeze the shot as the folder appears. So these moments are drawn first, behind a veil the colour of the stage (just
   short of opaque: what an opaque one covers isn't drawn), and the clock starts after that. Later visits skip through it.
   The pictures on the prints would add another third of a second. They are behind the cover, so they are only drawn once
   the opening is over (see pics). */
const REHEARSE = [700, 1400, 1750, 2050, 1250, 440, 110]
// as good as invisible, but the browser keeps what it has drawn ready (at 0 it throws it away)
const UNSEEN = 0.0015
const REHEARSE_MAX = 900 // ms; then it starts anyway
const FINISH_MS = 200 // a press, key or scroll plays what is left in this time

function introTimeline(root: HTMLElement, L: Layout, lite: boolean) {
  const all: Animation[] = []
  const get = (sel: string) => root.querySelector<HTMLElement>(sel)
  // (endDelay: they all end together too, so every one always reads the same time)
  const add = (el: Element | null, from: number, to: number, frames: Keyframe[], easing = "linear", end = INTRO_MS) => {
    if (!el) return null
    const a = el.animate(frames, { delay: from, duration: to - from, endDelay: end - to, fill: "both", easing })
    a.pause()
    all.push(a)
    return a
  }
  const title = get(".ffl-title")!
  const big = get(".ffl-big")!

  // measured before anything moves: where the cover's lettering is on screen, zoom included
  const box = root.getBoundingClientRect()
  const to = title.getBoundingClientRect()
  const range = document.createRange()
  range.selectNodeContents(title)
  const shown = parseFloat(getComputedStyle(title).fontSize) * L.zoom
  const em = range.getBoundingClientRect().width / shown // the name's width, in its own font size
  const size = Math.min((L.W * (L.compact ? 0.84 : 0.7)) / em, (L.H * 0.66) / 1.9)
  big.style.fontSize = size.toFixed(2) + "px"
  const at = (x: number, y: number, k: number) => "translate(" + x.toFixed(2) + "px," + y.toFixed(2) + "px) scale(" + k.toFixed(5) + ")"

  add(get(".ffl-glow"), 0, 900, [{ opacity: UNSEEN }, { opacity: 1 }], "ease-out")
  // the name rises, line by line, then travels to the cover
  big.querySelectorAll("span>span").forEach((line, i) => {
    add(line, i * 70, 430 + i * 70, [{ transform: "translateY(130%)" }, { transform: "none" }], "cubic-bezier(.16,.9,.3,1)")
  })
  add(big, 550, LAND, [{ transform: at((L.W - em * size) / 2, L.cy - size * 0.95, 1) }, { transform: at(to.left - box.left, to.top - box.top, shown / size) }], "cubic-bezier(.55,0,.2,1)")
  add(big, 0, LAND + 20, [{ opacity: 1 }, { opacity: 1, offset: 0.9999 }, { opacity: 0 }])
  add(title, LAND - 1, LAND, [{ opacity: UNSEEN }, { opacity: 1 }])
  // the one that ends early: its end says the folder has landed
  const landed = add(title, 0, LAND, [{ visibility: "visible" }, { visibility: "visible" }], "linear", LAND)!

  // the folder: heavy. It passes through its resting size at LAND, presses down a touch and comes back
  const rig = get(".ffl-rig")
  // it starts nearer the camera. On phones that is only as near as leaves its whole outline on screen, so it drops from
  // further up instead
  const high = Math.min(1.35, (L.W - 16) / (L.fw * L.zoom))
  const above = L.compact ? Math.max(0, Math.min(L.H * 0.1, L.cy - (L.fh * high) / 2 - 8)) : L.H * 0.035
  add(rig, 380, 820, [{ opacity: UNSEEN }, { opacity: 1 }], "cubic-bezier(.45,0,.6,1)")
  add(rig, 380, LAND, [{ translate: "0px " + (-above).toFixed(1) + "px" }, { translate: "0px 0px" }], "cubic-bezier(.45,0,.25,1)")
  add(rig, 400, 1500, [
    { scale: high, easing: "cubic-bezier(.5,0,.5,.86)" },
    { scale: 1, offset: (LAND - 400) / 1100, easing: "cubic-bezier(.2,.6,.5,1)" },
    { scale: 0.993, offset: (LAND + 100 - 400) / 1100, easing: "cubic-bezier(.4,0,.4,1)" },
    { scale: 1 },
  ])
  if (!lite) {
    const p = "perspective(1500px) "
    add(rig, 400, LAND, [{ transform: p + "rotateX(24deg) rotateZ(-6deg)" }, { transform: p + "rotateX(0deg) rotateZ(0deg)" }], "cubic-bezier(.45,0,.25,1)")
  }
  // its pale spine only catches the light once the name has passed over it
  add(get(".ffl-spine"), 760, 1080, [{ opacity: 0.25 }, { opacity: 1 }], "ease-in-out")
  const drop = get(".ffl-drop")
  add(drop, 400, LAND, [{ transform: "translateY(9%) scale(1.5)" }, { transform: "none" }], "cubic-bezier(.5,0,.5,.86)")
  add(drop, 400, INTRO_MS, [{ opacity: UNSEEN }, { opacity: 0.9, offset: (LAND - 400) / 2000 }, { opacity: 0 }])

  // the papers: light. Still tucked in as the folder lands, they slide out past their places and drift back
  const f = L.fh
  const slides = [[0, 1], [-1, 0.15], [0, -1]]
  root.querySelectorAll(".ffl-paper").forEach((el, i) => {
    const [x, y] = slides[i]
    const pos = (d: number) => (x * d).toFixed(2) + "px " + (y * d).toFixed(2) + "px"
    // (the middle one starts straight, or its corner would show beside the spine)
    if (i === 1) add(el, LAND - 50, LAND + 160, [{ rotate: -PAPER[1].r + "deg" }, { rotate: "0deg" }], "cubic-bezier(.2,.7,.35,1)")
    add(el, LAND - 100 + i * 50, LAND + 370 + i * 50, [
      { translate: pos(f * (i === 1 ? 0.015 : 0.034)), easing: "cubic-bezier(.2,.7,.35,1)" },
      { translate: pos(-Math.max(6, f * 0.016)), offset: 0.42, easing: "cubic-bezier(.45,0,.3,1)" },
      { translate: "0px 0px" },
    ])
  })

  // the clip: quick. It speeds up into the bite, and the folder gives 2px
  const clip = get(".ffl-bclip")
  add(clip, 1300, 1400, [{ opacity: UNSEEN }, { opacity: 1 }])
  add(clip, 1300, BITE, [{ translate: (L.bcW * 0.95).toFixed(1) + "px 0px", rotate: "9deg" }, { translate: "0px 0px", rotate: "0deg" }], "cubic-bezier(.5,0,.85,.6)")
  add(get(".ffl-shell"), BITE, BITE + 170, [{ translate: "0px 0px" }, { translate: "-2px 0px", offset: 0.12, easing: "cubic-bezier(.3,0,.3,1)" }, { translate: "0px 0px" }])

  // the light leaves the clip and crosses the cover; the small print shows up behind it
  const band = get(".ffl-band")
  add(band, BITE, 2200, [{ transform: "translateX(74%)" }, { transform: "translateX(-100%)" }], "cubic-bezier(.35,.1,.5,1)")
  add(band, BITE, 2200, [{ opacity: UNSEEN }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }])
  root.querySelectorAll(".ffl-head p").forEach((el) => add(el, 1700, 2100, [{ opacity: UNSEEN }, { opacity: 1 }], "ease-out"))
  add(get(".ffl-foot"), 1800, 2200, [{ opacity: UNSEEN }, { opacity: 1 }], "ease-out")

  // the prints rise out of the top (a little further than a hover lifts them) and settle back
  root.querySelectorAll(".ffl-sheet").forEach((el, i) => {
    add(el, 1840 + (3 - i) * 25, INTRO_MS - 60 + (3 - i) * 20, [
      { translate: "0px 0px", easing: "cubic-bezier(.3,0,.3,1)" },
      { translate: "0px " + (-(0.085 + 0.014 * i) * f).toFixed(1) + "px", offset: 0.45, easing: "cubic-bezier(.45,0,.3,1)" },
      { translate: "0px 0px" },
    ])
  })
  const done = add(get(".ffl-hint"), 1900, INTRO_MS, [{ opacity: 0 }, { opacity: 1 }], "ease-out")!
  return { all, landed, done }
}

export function FrostedFolderLookbook({
  title = "File 01",
  subtitle = "Capsule wardrobe lookbook",
  line,
  footer = "Handle with care",
  wordmark = "Folio",
  sheets,
  openLabel = "Open file",
  closeLabel = "Close file",
  tint = "#62c8d4",
  paper = "#f3f7f9",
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
    // calm: the folder ignores the pointer until the intro's name has landed on it
    calm: introOn,
    L: null as Layout | null, S: restState(n, defaultOpen), open: defaultOpen, raf: 0, last: 0, reduced: false,
    mx: 0, my: 0, tx: 0, ty: 0, vx: 0, vy: 0, hover: 0, lift: 0, vl: 0,
    rot: [] as number[], suspended: false, metal: "", gx: "0.0", back: false, front: "",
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
    const zoom = P.scale === 1 ? "" : " scale(" + P.scale.toFixed(5) + ")"
    shell.style.transform = s.flat && !zoom
      ? "translate3d(" + P.bx.toFixed(2) + "px," + P.by.toFixed(2) + "px,0)"
      : "translate3d(" + (lay.W / 2).toFixed(2) + "px," + lay.cy.toFixed(2) + "px,0) rotateX(" + (-s.ty * amp).toFixed(3) + "deg) rotateY(" + (s.tx * amp).toFixed(3) + "deg)" + zoom + " translate3d(" +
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
    if (s.raf || s.hidden) return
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
        const mx = s.calm ? 0 : s.mx
        const my = s.calm ? 0 : s.my
        const hover = s.calm ? 0 : s.hover
        while (left > 1e-6) {
          const h = Math.min(left, 0.008)
          left -= h
          s.vx += ((mx - s.tx) * 70 - s.vx * 11.5) * h
          s.tx += s.vx * h
          s.vy += ((my - s.ty) * 70 - s.vy * 11.5) * h
          s.ty += s.vy * h
          s.vl += ((hover - s.lift) * 150 - s.vl * 14) * h
          s.lift += s.vl * h
        }
        if (Math.abs(mx - s.tx) > 0.002 || Math.abs(my - s.ty) > 0.002 || Math.abs(s.vx) > 0.01 || Math.abs(s.vy) > 0.01) still = false
        if (Math.abs(hover - s.lift) > 0.003 || Math.abs(s.vl) > 0.01) still = false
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

  // ---- the opening animation (see introTimeline)
  const [ready, setReady] = React.useState(false) // the font and the folder's own images are in, and the tab has been visible
  const clock = React.useRef({ all: [] as Animation[], time: 0, rate: 1, playing: false })
  // plays what is left of it in FINISH_MS
  const finishIntro = React.useCallback(() => {
    const t = clock.current
    if (t.rate > 2) return
    if (!t.playing) {
      // not started yet: it will play at this speed
      t.rate = INTRO_MS / FINISH_MS
      return
    }
    const left = INTRO_MS - Number(t.all[0]?.currentTime)
    if (!(left > FINISH_MS)) return
    t.rate = left / FINISH_MS
    for (const a of t.all) a.updatePlaybackRate(t.rate)
  }, [])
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
    const needs = Promise.all([document.fonts.load("500 1em 'Archivo Cover'").catch(() => null), ...own.map(image)])
    // something that is stuck doesn't hold the page back for long
    void Promise.race([needs, new Promise((f) => window.setTimeout(f, 800))]).then(() => {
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
    // these only hurry it along: a press on the folder or the hint still opens the folder, straight away
    const opts = { capture: true, passive: true }
    const hurry = ["pointerdown", "keydown", "wheel"] as const
    for (const k of hurry) window.addEventListener(k, finishIntro, opts)
    return () => {
      off = true
      document.removeEventListener("visibilitychange", onVisible)
      for (const k of hurry) window.removeEventListener(k, finishIntro, opts)
    }
  }, [introOn, finishIntro])
  // builds the timeline; a resize in the middle builds it again for the new layout and carries on from the same moment
  React.useLayoutEffect(() => {
    const root = rootRef.current
    if (!introOn || !ready || !L || !root) return
    const t = clock.current
    const s = m.current
    const calmOff = () => {
      if (!s.calm) return
      s.calm = false
      if (s.mx || s.my || s.hover) kick()
    }
    let done: Animation
    let raf = 0
    if (s.reduced) {
      // reduced motion: the finished screen fades in
      t.all = Array.from(root.querySelectorAll(".ffl-rig,.ffl-hint,.ffl-glow"), (el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: "both" }))
      done = t.all[0]
      t.playing = true
      if (veilRef.current) veilRef.current.style.display = "none"
    } else {
      const made = introTimeline(root, L, s.flat)
      t.all = made.all
      done = made.done
      made.landed.onfinish = calmOff
      if (t.rate === 1 && s.flat) t.rate = LITE_RATE
      const play = () => {
        t.playing = true
        if (veilRef.current) veilRef.current.style.display = "none"
        for (const a of t.all) {
          a.currentTime = t.time
          a.playbackRate = t.rate
          if (!document.hidden && !(a === made.landed && t.time >= LAND)) a.play()
        }
        if (t.time >= LAND) calmOff()
      }
      if (t.playing) play()
      else {
        // the rehearsal: a frame for each moment; it stays at the last one, the name coming in, until the frames come
        // quickly again
        const from = performance.now()
        const seek = (ms: number) => {
          for (const a of t.all) a.currentTime = ms
        }
        let i = 0
        let last = from
        let quick = 0
        const next = () => {
          const now = performance.now()
          quick = i > REHEARSE.length && now - last < 25 ? quick + 1 : 0
          last = now
          if (quick >= 2 || t.rate > 2 || now - from > REHEARSE_MAX) return play()
          if (i < REHEARSE.length) seek(REHEARSE[i])
          i++
          raf = requestAnimationFrame(next)
        }
        next()
      }
    }
    done.onfinish = () => {
      calmOff()
      setIntroOn(false)
      introEnd.current?.()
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
  }, [introOn, ready, L, kick])
  React.useEffect(() => {
    if (pics >= 4 || (introOn && !open)) return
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
  // opened some other way (a #hash link): don't keep it waiting
  React.useEffect(() => {
    if (introOn && open) finishIntro()
  }, [introOn, open, finishIntro])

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
  const zoom = L ? L.zoom : 1
  // cover text: sized from the folder, but never smaller on screen than min px
  const text = (min: number, k: number) => (Math.max(min, fw * zoom * k) / zoom).toFixed(2) + "px"
  const vars = {
    "--ffl-cy": (L ? L.cy : 0) + "px",
    "--ffl-bg": background,
    "--ffl-tint": tint,
    "--ffl-paper": paper,
    "--ffl-t": (fw * 0.13).toFixed(2) + "px",
    "--ffl-s": text(13, 0.034),
    "--ffl-f": text(11, 0.024),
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
      {introOn && L ? (
        <div className="ffl-drop" aria-hidden="true" style={{ left: L.W / 2 - fw * zoom * 0.62, top: L.cy - fh * zoom * 0.6, width: fw * zoom * 1.24, height: fh * zoom * 1.24 }} />
      ) : null}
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
          {L && !L.compact ? <div className="ffl-tab" aria-hidden="true" /> : null}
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
                {introOn ? <div className="ffl-band" /> : null}
              </div>
            )}
            <div ref={faceRef} className="ffl-face">
              <div className="ffl-head">
                <h2 className="ffl-title">{title}</h2>
                {subtitle ? <p>{subtitle}</p> : null}
                {line ? <p>{line}</p> : null}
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
          <div className="ffl-spine" style={{ width: SPINE * 100 + "%" }} aria-hidden="true" />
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
      {introOn ? (
        <div className="ffl-big" aria-hidden="true">
          {title.split("\n").map((t) => (
            <span key={t}>
              <span>{t}</span>
            </span>
          ))}
        </div>
      ) : null}
      <button ref={hintRef} type="button" className="ffl-hint" style={{ bottom: (L ? L.vp : 18) - (HINT_HIT - HINT_H) / 2, height: HINT_HIT }} aria-expanded={open} onClick={() => toggle()}>
        <i aria-hidden="true" />
        {open ? closeLabel : openLabel}
      </button>
      {introOn ? <div ref={veilRef} className="ffl-veil" aria-hidden="true" /> : null}
    </div>
  )
}

export default FrostedFolderLookbook
