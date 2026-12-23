// Round 07: contact sheets of the opening, one frame every 0.1 s of what the visitor sees.
//   node scripts/intro-sheet.mjs [url] [from ms] [to ms] [step ms]   -> reports/07-measure/intro-<device>.webp
// The page's own animations are paused and moved to each moment, so every frame is exact.
import { chromium } from "playwright-core"
import sharp from "sharp"
import { mkdir } from "node:fs/promises"
import { fileURLToPath } from "node:url"
const url = process.argv[2] || "http://localhost:5179/"
const [from, to, every] = [3, 4, 5].map((i, k) => Number(process.argv[i]) || [0, 0, 100][k])
const out = fileURLToPath(new URL("../reports/07-measure/", import.meta.url))
await mkdir(out, { recursive: true })
const browser = await chromium.launch({ channel: "msedge" })
const run = async (name, w, h, touch, cols, tw) => {
  const page = await (await browser.newContext({ viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch, deviceScaleFactor: touch ? 2 : 1 })).newPage()
  await page.goto(url)
  await page.waitForFunction(() => document.querySelector(".ffl-veil")?.style.display === "none")
  const rate = await page.evaluate(() => {
    const a = (window.__intro = document.getAnimations().filter((x) => !(x instanceof CSSTransition)))
    a.forEach((x) => { x.pause(); x.currentTime = 0 })
    return a[0].playbackRate
  })
  await page.waitForLoadState("networkidle")
  const end = to || 3200 / rate - 1
  const th = Math.round((tw * h) / w)
  const tiles = []
  for (let t = from; t <= end + every - 1; t += every) {
    const at = Math.min(t, end)
    await page.evaluate((c) => { window.__intro.forEach((x) => (x.currentTime = c)); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))) }, at * rate)
    const label = Buffer.from(`<svg width="90" height="22"><text x="6" y="16" font-family="Arial" font-size="14" fill="#ff0">${(at / 1000).toFixed(2)} s</text></svg>`)
    tiles.push(await sharp(await page.screenshot()).resize(tw, th).composite([{ input: label, left: 0, top: 0 }]).png().toBuffer())
  }
  await sharp({ create: { width: cols * (tw + 4), height: Math.ceil(tiles.length / cols) * (th + 4), channels: 3, background: "#444" } })
    .composite(tiles.map((input, i) => ({ input, left: (i % cols) * (tw + 4), top: Math.floor(i / cols) * (th + 4) })))
    .webp({ quality: 85 }).toFile(`${out}intro-${name}${from || to ? "-part" : ""}.webp`)
}
await Promise.all([run("desktop", 1440, 900, false, 5, 400), run("phone", 390, 844, true, 7, 230)])
await browser.close()
