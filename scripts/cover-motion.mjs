// Round 04: is closed-to-open (and back, and reversed halfway) free of jumps now the closed folder is shown larger?
//   node scripts/cover-motion.mjs [url]  -> reports/04-measure/motion.png and a summary
// Records every frame's on-screen positions and reports the biggest move of any corner between two frames, and the
// biggest change of the folder's scale.
import { chromium } from "playwright-core"
import sharp from "sharp"
import { fileURLToPath } from "node:url"
const url = process.argv[2] || "http://localhost:5179/"
const browser = await chromium.launch({ channel: "msedge" })
const fresh = async (w, h, scheme) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: scheme })
  await ctx.addInitScript(() => sessionStorage.setItem("intro-seen", "1"))
  const page = await ctx.newPage()
  await page.goto(url, { waitUntil: "networkidle" })
  await page.waitForSelector(".ffl-rig[style*='visible']")
  return page
}
const record = (page, clicks) =>
  page.evaluate(async (clicks) => {
    const q = (s) => document.querySelector(s)
    const shell = q(".ffl-shell")
    const els = { shell, clip: q(".ffl-bclip"), print4: document.querySelectorAll("button.ffl-in")[3] }
    const rows = []
    const t0 = performance.now()
    let next = 0
    let idle = 0
    while (idle < 20) {
      await new Promise(requestAnimationFrame)
      const t = performance.now() - t0
      if (next < clicks.length && t >= clicks[next]) { q(".ffl-hint").click(); next++ }
      const r = { t, scale: shell.getBoundingClientRect().height / shell.offsetHeight }
      for (const k in els) { const b = els[k].getBoundingClientRect(); r[k] = [b.left, b.top, b.right, b.bottom] }
      rows.push(r)
      idle = next === clicks.length && !q("[data-moving]") ? idle + 1 : 0
    }
    const out = { frames: rows.length, ms: Math.round(rows.at(-1).t), from: rows[0].scale, to: rows.at(-1).scale, maxScaleStep: 0, longestFrame: 0 }
    for (const k in els) out[k] = 0
    for (let i = 1; i < rows.length; i++) {
      const f = 16.7 / Math.max(8, rows[i].t - rows[i - 1].t) // per 1/60 s, whatever the frame took
      out.longestFrame = Math.max(out.longestFrame, rows[i].t - rows[i - 1].t)
      out.maxScaleStep = Math.max(out.maxScaleStep, Math.abs(rows[i].scale - rows[i - 1].scale) * f)
      for (const k in els) for (let j = 0; j < 4; j++) out[k] = Math.max(out[k], Math.abs(rows[i][k][j] - rows[i - 1][k][j]) * f)
    }
    for (const k in out) out[k] = +out[k].toFixed(4)
    return out
  }, clicks)
const a = await fresh(1440, 900)
console.log("open       ", JSON.stringify(await record(a, [0])))
console.log("close      ", JSON.stringify(await record(a, [0])))
console.log("open, close halfway", JSON.stringify(await record(a, [0, 500])))
// filmstrip of an open: the page's own clock is slowed by replacing performance.now, so screenshots can keep up
const p = await fresh(1440, 900)
await p.evaluate(() => { const real = performance.now.bind(performance); let t = real(); window.__adv = (ms) => (t += ms); performance.now = () => t })
await p.evaluate(() => document.querySelector(".ffl-hint").click())
const tiles = []
for (let i = 0; i < 16; i++) {
  tiles.push(await sharp(await p.screenshot()).resize(480, 300).toBuffer())
  for (let k = 0; k < 5; k++) { await p.evaluate(() => { window.__adv(16); return new Promise(requestAnimationFrame) }) }
}
await sharp({ create: { width: 1920, height: 1200, channels: 3, background: "#000" } }).composite(tiles.map((input, i) => ({ input, left: (i % 4) * 480, top: Math.floor(i / 4) * 300 }))).png().toFile(fileURLToPath(new URL("../reports/04-measure/motion.png", import.meta.url)))
const r = await fresh(1440, 900, "reduce")
await r.click(".ffl-hint"); await r.waitForTimeout(200)
console.log("reduced motion opens:", await r.evaluate(() => document.querySelector(".ffl-root").classList.contains("ffl-open")))
await browser.close()
