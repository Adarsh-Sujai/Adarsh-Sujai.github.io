import * as React from "react"
import { portfolio } from "@/data/portfolio"
import type { SheetPose } from "@/components/ui/frosted-folder-lookbook"
import { PREVIEWS } from "@/components/previews"
import { PAGES, type Zoom } from "@/components/pages/pages"
import { PaperClipSvg } from "@/components/icons"

/* The "book page": a sheet pulled out of the folder. Opening, the clicked print lifts off the
   table and grows into the page (a shared-element / FLIP transition: the page starts on the
   print's box and rotation, the print's face cross-fades into the page's content); closing runs
   it backwards into the print. Prev/next turn the page. It is a modal dialog with a focus trap. */

type Props = {
  index: number
  /** false starts the closing animation; onClosed fires when it is done. */
  open: boolean
  /** "flip" grows from the print; "fade" just appears (direct #hash links). */
  mode: "flip" | "fade"
  getOrigin: (index: number) => SheetPose | null
  onRequestClose: () => void
  onClosed: () => void
  onNavigate: (index: number) => void
}

const OPEN_MS = 640
const CLOSE_MS = 600
const FADE_MS = 180
const EASE_OUT = "cubic-bezier(.2,.8,.2,1)"
// the page is a sheet of card: it takes a moment to get going (EASE_OUT covers half the way in the first tenth)
const EASE_CARD = "cubic-bezier(.3,.1,.15,1)"
const sections = portfolio.sections
const FOCUSABLE = 'a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])'

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

/** Transform that puts the page (final box F) onto the print. */
function toPrint(F: DOMRect, o: SheetPose) {
  const r = o.el.getBoundingClientRect()
  const dx = r.left + r.width / 2 - (F.left + F.width / 2)
  const dy = r.top + r.height / 2 - (F.top + F.height / 2)
  return {
    dx,
    dy,
    page: `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) rotate(${o.rotate.toFixed(2)}deg) scale(${(o.width / F.width).toFixed(4)},${(o.height / F.height).toFixed(4)})`,
  }
}

function Face({ index, w }: { index: number; w: number }) {
  const s = sections[index]
  const Preview = PREVIEWS[s.id]
  const vars = {
    "--ffl-paper": "#f3f7f9",
    "--ffl-c": Math.max(9.5, Math.min(13, w * 0.056)).toFixed(2) + "px",
    "--ffl-m": Math.max(6, Math.round(w * 0.05)) + "px",
  } as React.CSSProperties
  return (
    <div className="ffl-in" style={vars}>
      <span className="ffl-photo" style={{ display: "block" }}>
        <span className="ffl-pv">
          <Preview />
        </span>
      </span>
      <span className="ffl-cap">
        <span className="ffl-name">{s.title}</span>
        <span className="ffl-code">{s.code}</span>
        <span className="ffl-det">{s.detail}</span>
      </span>
    </div>
  )
}

export function FilePage({ index, open, mode, getOrigin, onRequestClose, onClosed, onNavigate }: Props) {
  const n = sections.length
  const s = sections[index]
  const Page = PAGES[s.id]
  const rootRef = React.useRef<HTMLDivElement>(null)
  const backRef = React.useRef<HTMLDivElement>(null)
  const paperRef = React.useRef<HTMLDivElement>(null)
  const bodyRef = React.useRef<HTMLDivElement>(null)
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const ghostRef = React.useRef<HTMLDivElement>(null)
  const lightRef = React.useRef<HTMLDivElement>(null)
  const [ghost, setGhost] = React.useState<{ index: number; w: number; h: number } | null>(null)
  const [turn, setTurn] = React.useState<"next" | "prev" | null>(null)
  const [zoom, setZoom] = React.useState<{ images: string[]; i: number; title: string } | null>(null)
  const busy = React.useRef(false)
  const opened = React.useRef(false)
  /** the ghost's animation, started once React has actually rendered the ghost */
  const ghostRun = React.useRef<((g: HTMLDivElement) => void) | null>(null)
  const zoomOpener = React.useRef<HTMLElement | null>(null)

  /* ---- opening */
  React.useLayoutEffect(() => {
    if (opened.current) return
    opened.current = true
    const paper = paperRef.current
    const body = bodyRef.current
    const back = backRef.current
    if (!paper || !body || !back) return
    const focusIn = () => scrollRef.current?.focus({ preventScroll: true })
    if (reducedMotion()) {
      focusIn()
      return
    }
    const o = mode === "flip" ? getOrigin(index) : null
    back.animate([{ opacity: 0 }, { opacity: 1 }], { duration: o ? OPEN_MS * 0.7 : 260, easing: "ease-out" })
    if (!o) {
      paper.animate([{ opacity: 0, transform: "translateY(18px) scale(.985)" }, { opacity: 1, transform: "none" }], { duration: 340, easing: EASE_OUT })
      focusIn()
      return
    }
    busy.current = true
    const F = paper.getBoundingClientRect()
    const t = toPrint(F, o)
    paper.animate(
      [
        { transform: t.page, boxShadow: "0 10px 24px -10px rgba(0,0,0,.62)" },
        { transform: "none", boxShadow: "0 60px 120px -40px rgba(0,0,0,.85)" },
      ],
      { duration: OPEN_MS, easing: EASE_CARD },
    )
    body.animate([{ opacity: 0 }, { opacity: 0, offset: 0.22 }, { opacity: 1 }], { duration: OPEN_MS, easing: "linear" })
    // the print's face rides along on top and fades out as the page takes over
    const fit = Math.min(F.width / o.width, F.height / o.height) * 0.92
    ghostRun.current = (g) => {
      const r = o.el.getBoundingClientRect()
      g.style.left = r.left + r.width / 2 - o.width / 2 + "px"
      g.style.top = r.top + r.height / 2 - o.height / 2 + "px"
      const a = g.animate(
        [
          { transform: `rotate(${o.rotate}deg) scale(1)`, opacity: 1 },
          { opacity: 1, offset: 0.18 },
          { opacity: 0, offset: 0.55 },
          { transform: `translate(${-t.dx}px,${-t.dy}px) rotate(0deg) scale(${fit})`, opacity: 0 },
        ],
        { duration: OPEN_MS, easing: EASE_CARD, fill: "forwards" },
      )
      a.onfinish = () => {
        setGhost(null)
        busy.current = false
      }
    }
    setGhost({ index, w: o.width, h: o.height })
    focusIn()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* ---- closing: the opening run backwards, back into the print that is showing now */
  React.useLayoutEffect(() => {
    if (open) return
    const root = rootRef.current
    const paper = paperRef.current
    const body = bodyRef.current
    const back = backRef.current
    let done = false
    let timer = 0
    const finish = () => {
      if (done) return
      done = true
      window.clearTimeout(timer)
      onClosed()
    }
    if (!root || !paper || !body || !back) return finish()
    // whatever is still running (the open, a page turn) stops where it is
    root.getAnimations({ subtree: true }).forEach((a) => a.cancel())
    setGhost(null)
    busy.current = true
    // never leave a dead dialog on screen if the animations can't run (e.g. a hidden tab)
    timer = window.setTimeout(finish, (reducedMotion() ? FADE_MS : CLOSE_MS) + 500)

    if (reducedMotion()) {
      root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS, easing: "ease-out", fill: "forwards" }).onfinish = finish
      return
    }
    const o = getOrigin(index)
    if (!o) {
      back.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: "ease-in", fill: "forwards" })
      paper.animate([{ opacity: 1 }, { opacity: 0, transform: "translateY(18px) scale(.985)" }], { duration: 260, easing: "ease-in", fill: "forwards" }).onfinish = finish
      return
    }
    const F = paper.getBoundingClientRect()
    const t = toPrint(F, o)
    // the dim and blur on the folder lift as the page goes back
    back.animate([{ opacity: 1 }, { opacity: 0 }], { duration: CLOSE_MS, easing: EASE_OUT, fill: "forwards" })
    body.animate([{ opacity: 1 }, { opacity: 0, offset: 0.3 }, { opacity: 0 }], { duration: CLOSE_MS, easing: "linear", fill: "forwards" })
    paper.animate(
      [
        { transform: "none", boxShadow: "0 60px 120px -40px rgba(0,0,0,.85)" },
        { transform: t.page, boxShadow: "0 10px 24px -10px rgba(0,0,0,.62)" },
      ],
      { duration: CLOSE_MS, easing: EASE_CARD, fill: "forwards" },
    )
    // the print's face fades back in on top and lands exactly on the print
    const fit = Math.min(F.width / o.width, F.height / o.height) * 0.92
    ghostRun.current = (g) => {
      const r = o.el.getBoundingClientRect()
      g.style.left = r.left + r.width / 2 - o.width / 2 + "px"
      g.style.top = r.top + r.height / 2 - o.height / 2 + "px"
      // cross-fade on linear time so the face comes in as the page's content goes out
      g.animate([{ opacity: 0 }, { opacity: 0, offset: 0.1 }, { opacity: 1, offset: 0.38 }, { opacity: 1 }], {
        duration: CLOSE_MS,
        easing: "linear",
        fill: "forwards",
      })
      g.animate(
        [{ transform: `translate(${-t.dx}px,${-t.dy}px) rotate(0deg) scale(${fit})` }, { transform: `rotate(${o.rotate}deg) scale(1)` }],
        { duration: CLOSE_MS, easing: EASE_CARD, fill: "forwards" },
      ).onfinish = finish
    }
    setGhost({ index, w: o.width, h: o.height })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  /* ---- start the ghost's animation in the same frame it first renders */
  React.useLayoutEffect(() => {
    const g = ghostRef.current
    const run = ghostRun.current
    if (!ghost || !g || !run) return
    ghostRun.current = null
    run(g)
  }, [ghost])

  /** every way of closing goes through here: ignored while anything is animating */
  const close = React.useCallback(() => {
    if (open && !busy.current) onRequestClose()
  }, [open, onRequestClose])

  /* ---- page turns */
  const go = React.useCallback(
    (dir: 1 | -1) => {
      if (!open) return
      setTurn(dir > 0 ? "next" : "prev")
      onNavigate((index + dir + n) % n)
    },
    [index, n, onNavigate, open],
  )
  React.useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 })
  }, [index])

  /* ---- lightbox */
  const onZoom: Zoom = React.useCallback((images, i, title) => {
    zoomOpener.current = document.activeElement as HTMLElement | null
    setZoom({ images, i, title })
  }, [])
  const closeZoom = React.useCallback(() => {
    setZoom(null)
    requestAnimationFrame(() => zoomOpener.current?.focus({ preventScroll: true }))
  }, [])
  React.useEffect(() => {
    if (zoom) lightRef.current?.querySelector<HTMLElement>(".lb-close")?.focus()
  }, [zoom !== null]) // eslint-disable-line react-hooks/exhaustive-deps

  /* ---- keyboard: Escape, arrows, focus trap */
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault()
        if (zoom) closeZoom()
        else close()
        return
      }
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        if (e.altKey || e.ctrlKey || e.metaKey) return
        const d = e.key === "ArrowRight" ? 1 : -1
        e.preventDefault()
        if (zoom) setZoom({ ...zoom, i: (zoom.i + d + zoom.images.length) % zoom.images.length })
        else go(d as 1 | -1)
        return
      }
      if (e.key === "Tab") {
        const box = zoom ? lightRef.current : paperRef.current
        if (!box) return
        const items = Array.from(box.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null || el === document.activeElement)
        if (!items.length) return
        const first = items[0]
        const last = items[items.length - 1]
        const act = document.activeElement as HTMLElement | null
        if (!act || !box.contains(act)) {
          e.preventDefault()
          first.focus()
        } else if (e.shiftKey && (act === first || act === scrollRef.current)) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && act === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [zoom, go, close, closeZoom])

  const prev = sections[(index - 1 + n) % n]
  const next = sections[(index + 1) % n]
  const titleId = "fp-title"

  return (
    <div ref={rootRef} className={"fp-root" + (open ? "" : " fp-closing")}>
      <div ref={backRef} className="fp-backdrop" onClick={close} aria-hidden="true" />
      <div ref={paperRef} className="fp-paper" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <PaperClipSvg className="fp-clip" height={76} />
        <div ref={bodyRef} className="fp-body">
          <header className="fp-bar">
            <h2 id={titleId} className="fp-label">
              <span>{s.code}</span>
              <i aria-hidden="true">·</i>
              <span>{s.title}</span>
            </h2>
            <nav className="fp-nav" aria-label="Files">
              <button type="button" className="fp-navbtn" onClick={() => go(-1)} aria-label={"Previous file: " + prev.title}>
                <span aria-hidden="true">←</span>
                <span className="fp-navtxt">{prev.code}</span>
              </button>
              <span className="fp-count" aria-hidden="true">
                {index + 1} / {n}
              </span>
              <button type="button" className="fp-navbtn" onClick={() => go(1)} aria-label={"Next file: " + next.title}>
                <span className="fp-navtxt">{next.code}</span>
                <span aria-hidden="true">→</span>
              </button>
              <button type="button" className="fp-close" onClick={close} aria-label="Close file">
                <span className="fp-navtxt">Close file</span>
                <span aria-hidden="true" className="fp-x">×</span>
              </button>
            </nav>
          </header>
          <div ref={scrollRef} className="fp-scroll" tabIndex={-1} aria-labelledby={titleId} role="document">
            <div key={index} className={"fp-content" + (turn ? " fp-turn-" + turn : "")}>
              <Page onZoom={onZoom} scroller={scrollRef} />
            </div>
          </div>
        </div>
      </div>

      {ghost ? (
        <div ref={ghostRef} className="fp-ghost" style={{ width: ghost.w, height: ghost.h }} aria-hidden="true">
          <Face index={ghost.index} w={ghost.w} />
        </div>
      ) : null}

      {zoom ? (
        <div ref={lightRef} className="lb-root" role="dialog" aria-modal="true" aria-label={`${zoom.title}, screenshot ${zoom.i + 1} of ${zoom.images.length}`}>
          <div className="lb-back" onClick={closeZoom} aria-hidden="true" />
          <figure className="lb-fig">
            <img key={zoom.images[zoom.i]} src={zoom.images[zoom.i]} alt={`${zoom.title}, screenshot ${zoom.i + 1}`} width={600} height={1351} />
            <figcaption>
              <span>{zoom.title}</span>
              <span>
                {zoom.i + 1} / {zoom.images.length}
              </span>
            </figcaption>
          </figure>
          <div className="lb-ctrl">
            <button type="button" onClick={() => setZoom({ ...zoom, i: (zoom.i - 1 + zoom.images.length) % zoom.images.length })} aria-label="Previous screenshot">
              ←
            </button>
            <button type="button" onClick={() => setZoom({ ...zoom, i: (zoom.i + 1) % zoom.images.length })} aria-label="Next screenshot">
              →
            </button>
            <button type="button" className="lb-close" onClick={closeZoom} aria-label="Close screenshot">
              ×
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
