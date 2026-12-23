// Round 07: is the closed cover at rest the same picture as in the reference build (commit b959bee)?
//   node scripts/cover-same.mjs <reference url> <url>
// Compares every pixel of the resting closed folder, first visit after the opening included, with the pointer away.
import { chromium } from "playwright-core"
import sharp from "sharp"
const [ref, url] = [process.argv[2], process.argv[3] || "http://localhost:4179/"]
// drawn by the processor: the graphics card rounds a shade differently from run to run
const browser = await chromium.launch({ channel: "msedge", args: ["--disable-gpu", "--disable-checker-imaging"] })
const SIZES = [[1440, 900, false, 1], [390, 844, true, 3], [390, 844, true, 1], [360, 640, true, 2], [1920, 1080, false, 1], [768, 1024, true, 2]]
const shoot = async (u, [w, h, touch, dpr], seen) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: touch, hasTouch: touch })
  if (seen) await ctx.addInitScript(() => sessionStorage.setItem("intro-seen", "1"))
  const page = await ctx.newPage()
  await page.goto(u, { waitUntil: "networkidle" })
  await page.waitForFunction(() => document.querySelector(".ffl-rig[style*='visible']") && !document.querySelector(".ffl-intro") && !document.querySelector("[data-moving]"), null, { timeout: 20000 })
  // drawn afresh: the browser keeps a slightly softer copy of a layer it has just animated
  await page.evaluate(async () => {
    const r = document.querySelector(".ffl-root"), wait = (ms) => new Promise((f) => setTimeout(f, ms))
    r.style.display = "none"; await wait(100); r.style.display = ""; await wait(500)
  })
  const png = await page.screenshot()
  const text = await page.evaluate(() => [...document.querySelectorAll(".ffl-head > *, .ffl-foot p, p.ffl-foot, .ffl-hint")].map((e) => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return [e.textContent, c.fontFamily, c.fontSize, c.fontWeight, c.letterSpacing, c.color, r.x, r.y, r.width, r.height].join(" ") }).join("\n"))
  await ctx.close()
  return { px: await sharp(png).removeAlpha().raw().toBuffer(), text }
}
let bad = 0
const one = async (s) => {
  const [a, b, c] = await Promise.all([shoot(ref, s, true), shoot(url, s, true), shoot(url, s, false)])
  const wide = s[0] * s[3]
  let far = ""
  const count = (x) => {
    let n = 0, max = 0, l = 1e9, t = 1e9, r = 0, d = 0
    for (let i = 0; i < a.px.length; i += 3) {
      const e = Math.max(Math.abs(a.px[i] - x.px[i]), Math.abs(a.px[i + 1] - x.px[i + 1]), Math.abs(a.px[i + 2] - x.px[i + 2]))
      if (!e) continue
      const px = i / 3, X = px % wide, Y = Math.floor(px / wide)
      n++; max = Math.max(max, e); l = Math.min(l, X); r = Math.max(r, X); t = Math.min(t, Y); d = Math.max(d, Y)
    }
    if (n) far += ` [largest ${max}/255, within ${l},${t} to ${r},${d}]`
    return n
  }
  const n = [count(b), count(c)]
  const same = a.text === b.text && a.text === c.text
  if (n[0] || n[1] || !same) bad++
  console.log(n[0] || n[1] || !same ? "FAIL" : "ok  ", `${s[0]}x${s[1]} @${s[3]}x: ${n[0]} of ${a.px.length / 3} pixels differ; after the opening ${n[1]}; lettering ${same ? "identical" : "DIFFERS"}${far}`)
}
for (let i = 0; i < SIZES.length; i += 2) await Promise.all(SIZES.slice(i, i + 2).map(one))
await browser.close()
process.exitCode = bad ? 1 : 0
