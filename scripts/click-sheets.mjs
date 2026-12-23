// Round 06: contact sheets of what follows the opening, at desktop and phone size.
//   node scripts/click-sheets.mjs [url]   -> reports/06-measure/<device>-<what>.webp
//   node scripts/click-sheets.mjs <url> print before/   just the print sheets, into a subfolder
// The page runs on a clock this script moves, for the springs (performance.now) and the animations alike.
import { chromium } from "playwright-core"
import sharp from "sharp"
import { mkdir } from "node:fs/promises"
import { fileURLToPath } from "node:url"
const url = process.argv[2] || "http://localhost:5179/"
const only = process.argv[3] || "" // e.g. "print": just those sheets
const out = fileURLToPath(new URL(`../reports/06-measure/${process.argv[4] || ""}`, import.meta.url))
await mkdir(out, { recursive: true })
const browser = await chromium.launch({ channel: "msedge" })
const D = { viewport: { width: 1440, height: 900 } }
const P = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }
const start = async (opt) => {
  const page = await (await browser.newContext(opt)).newPage()
  await page.addInitScript(() => {
    sessionStorage.setItem("intro-seen", "1")
    const real = performance.now.bind(performance)
    let held = 0
    performance.now = () => held || real()
    // an animation made while the clock is held waits for it too
    const animate = Element.prototype.animate
    Element.prototype.animate = function (...a) { const x = animate.apply(this, a); if (held) x.pause(); return x }
    window.__hold = () => { held = real() }
    window.__go = async (ms) => {
      for (let left = ms; left > 0; left -= 10) {
        held += Math.min(10, left)
        for (const a of document.getAnimations()) {
          if (a.playState !== "finished") a.pause()
          const end = a.effect.getComputedTiming().endTime
          const t = (a.currentTime || 0) + Math.min(10, left)
          if (t >= end) a.finish()
          else a.currentTime = t
        }
        await new Promise(requestAnimationFrame)
      }
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    }
  })
  await page.goto(url, { waitUntil: "networkidle" })
  await page.waitForTimeout(400)
  await page.evaluate(() => __hold())
  return page
}
const film = async (page, name, steps, every, act = {}) => {
  const { width, height } = page.viewportSize()
  const tw = width > 700 ? 400 : 200
  const th = Math.round((tw * height) / width)
  const cols = width > 700 ? 5 : 8
  const tiles = []
  for (let i = 0; i < steps; i++) {
    if (act[i]) await act[i]()
    const label = Buffer.from(`<svg width="90" height="22"><text x="6" y="16" font-family="Arial" font-size="14" fill="#ff0">${i * every} ms</text></svg>`)
    tiles.push(await sharp(await page.screenshot()).resize(tw, th).composite([{ input: label, left: 0, top: 0 }]).png().toBuffer())
    await page.evaluate((ms) => __go(ms), every)
  }
  await sharp({ create: { width: cols * (tw + 4), height: Math.ceil(steps / cols) * (th + 4), channels: 3, background: "#444" } })
    .composite(tiles.map((input, i) => ({ input, left: (i % cols) * (tw + 4), top: Math.floor(i / cols) * (th + 4) }))).webp({ quality: 82 }).toFile(`${out}${name}.webp`)
}
const toggle = (page) => () => page.evaluate(() => document.querySelector(".ffl-hint").click())
const jobs = []
for (const [dev, opt] of [["desktop", D], ["phone", P]]) {
  if (!only || only === "open") jobs.push(async () => { const p = await start(opt); await film(p, dev + "-open", dev === "phone" ? 16 : 15, 80, { 0: toggle(p) }) })
  if (!only || only === "reverse") jobs.push(async () => { const p = await start(opt); await film(p, dev + "-reverse", dev === "phone" ? 16 : 15, 80, { 0: toggle(p), 5: toggle(p) }) })
  if (!only || only === "print") jobs.push(async () => {
    const p = await start(opt)
    await toggle(p)()
    await p.evaluate(() => __go(2200))
    await film(p, dev + "-print", 20, 70, { 0: () => p.evaluate(() => document.querySelectorAll("button.ffl-in")[2].click()), 10: () => p.keyboard.press("Escape") })
  })
}
if (!only || only === "hover") jobs.push(async () => { const p = await start(D); await film(p, "desktop-hover", 15, 50, { 0: () => p.mouse.move(760, 430), 9: () => p.mouse.move(60, 430) }) })
for (let i = 0; i < jobs.length; i += 4) await Promise.all(jobs.slice(i, i + 4).map((j) => j()))
await browser.close()
