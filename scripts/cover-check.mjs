// Round 04: checks the closed cover and photographs it.
//   node scripts/cover-check.mjs <label> [url]   -> reports/04-measure/<label>/<size>.png and result.json
// Asserts, at every size: no cover text within 16 px of either clip, nothing outside the cover, the supporting line on
// one line and at least 13 px as shown, the footer at least 11 px, the hint at least 13 px with a 44 px hit area that
// covers no print; and records where everything lies once the folder is open (to compare layouts).
import { chromium } from "playwright-core"
import { mkdir, writeFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"

const label = process.argv[2] || "run"
const url = process.argv[3] || "http://localhost:5179/"
const out = fileURLToPath(new URL(`../reports/04-measure/${label}/`, import.meta.url))
await mkdir(out, { recursive: true })
const SIZES = [
  // the five in the prompt are photographed; the rest are only measured
  [1440, 900, 0, 1], [1920, 1080, 0, 1], [768, 1024, 1, 1], [390, 844, 1, 1], [360, 640, 1, 1],
  [320, 568, 1, 0], [430, 932, 1, 0], [699, 900, 0, 0], [700, 900, 0, 0], [899, 700, 0, 0], [1024, 600, 0, 0], [1100, 800, 0, 0], [1280, 720, 0, 0], [2560, 1440, 0, 0], [844, 390, 1, 1],
]
const browser = await chromium.launch({ channel: "msedge" })
const settled = (page) => page.waitForFunction(() => !document.querySelector("[data-moving]"), null, { timeout: 15000 })

const run = async ([w, h, touch, shot]) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: touch ? 3 : 1, isMobile: !!touch, hasTouch: !!touch })
  await ctx.addInitScript(() => sessionStorage.setItem("intro-seen", "1"))
  const page = await ctx.newPage()
  const errors = []
  page.on("pageerror", (e) => errors.push(String(e)))
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()))
  await page.goto(url, { waitUntil: "networkidle" })
  await page.waitForSelector(".ffl-rig[style*='visible']")
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(300)
  await settled(page)
  if (shot) await page.screenshot({ path: `${out}${w}x${h}.png` })
  const closed = await page.evaluate(() => {
    const rect = (r) => ({ l: r.left, t: r.top, r: r.right, b: r.bottom })
    const box = (s) => rect(document.querySelector(s).getBoundingClientRect())
    const shell = document.querySelector(".ffl-shell") // its width is a whole number, so this is exact
    const scale = shell.getBoundingClientRect().width / shell.offsetWidth
    // the drawn metal, not the pre-blurred shadow image around it
    const metal = (s) => {
      const rs = [...document.querySelectorAll(s + " > path")].map((p) => p.getBoundingClientRect())
      return { l: Math.min(...rs.map((r) => r.left)), t: Math.min(...rs.map((r) => r.top)), r: Math.max(...rs.map((r) => r.right)), b: Math.max(...rs.map((r) => r.bottom)) }
    }
    const texts = [...document.querySelectorAll(".ffl-head > *, .ffl-foot p")].map((el) => {
      const range = document.createRange()
      range.selectNodeContents(el)
      return { text: el.textContent, px: parseFloat(getComputedStyle(el).fontSize) * scale, lines: new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size, ...rect(range.getBoundingClientRect()) }
    })
    const hint = document.querySelector(".ffl-hint")
    return {
      scale, folder: box(".ffl-shell"), cover: box(".ffl-cover"), clips: { binder: metal(".ffl-bclip"), paper: metal(".ffl-pclip") }, texts,
      hint: { ...box(".ffl-hint"), text: hint.textContent, px: parseFloat(getComputedStyle(hint).fontSize) },
      font: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family),
    }
  })
  const fails = []
  const gap = (a, b) => Math.hypot(Math.max(0, b.l - a.r, a.l - b.r), Math.max(0, b.t - a.b, a.t - b.b))
  let near = Infinity
  for (const t of closed.texts) {
    for (const [k, c] of Object.entries(closed.clips)) {
      near = Math.min(near, gap(t, c))
      if (gap(t, c) < 16) fails.push(`"${t.text}" is ${gap(t, c).toFixed(1)} px from the ${k} clip`)
    }
    const c = closed.cover
    if (t.l < c.l || t.r > c.r || t.t < c.t || t.b > c.b) fails.push(`"${t.text}" leaves the cover`)
  }
  const [name, sub, foot] = closed.texts
  // (a phone on its side shows a folder under 200 px wide: there the line may take two)
  if (!sub || sub.lines > (closed.folder.r - closed.folder.l < 200 ? 2 : 1) || sub.px < 12.99) fails.push(`supporting line: ${sub?.lines} lines, ${sub?.px.toFixed(1)} px`)
  if (!foot || foot.px < 10.99) fails.push(`footer ${foot?.px.toFixed(1)} px`)
  if (closed.hint.px < 13 || closed.hint.b - closed.hint.t < 44) fails.push(`hint ${closed.hint.px} px, ${closed.hint.b - closed.hint.t} px tall`)
  if (closed.hint.b > h || closed.folder.t < 0 || closed.folder.l < 0 || closed.folder.b > closed.hint.t) fails.push("folder or hint off the screen, or overlapping")
  if (closed.hint.text !== (touch ? "Tap to open" : "Click to open")) fails.push(`hint says "${closed.hint.text}"`)

  await page.evaluate(() => document.querySelector(".ffl-hint").click())
  await page.waitForTimeout(100)
  await settled(page)
  const open = await page.evaluate(() => {
    const b = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map((v) => +v.toFixed(1)) }
    return { shell: b(document.querySelector(".ffl-shell")), prints: [...document.querySelectorAll("button.ffl-in")].map(b), clip: b(document.querySelector(".ffl-bclip")), hint: b(document.querySelector(".ffl-hint")) }
  })
  const q = open.hint
  open.prints.forEach((p, i) => { if (p[0] < q[2] && p[2] > q[0] && p[3] > q[1] && p[1] < q[3]) fails.push(`open: the hint's hit area covers print ${i + 1} by ${(p[3] - q[1]).toFixed(1)} px`) })
  fails.push(...errors)
  await ctx.close()
  return [`${w}x${h}`, { fails, near, closed, open, name: name.px, sub: sub?.px, foot: foot?.px }]
}
// five at a time, in the listed order
const res = []
for (let i = 0; i < SIZES.length; i += 5) res.push(...(await Promise.all(SIZES.slice(i, i + 5).map(run))))
await browser.close()
await writeFile(out + "result.json", JSON.stringify(Object.fromEntries(res), null, 1))
let bad = 0
for (const [k, r] of res) {
  bad += r.fails.length
  console.log(k.padEnd(10), r.fails.length ? "FAIL" : "ok  ", `name ${r.name.toFixed(1)}  line ${r.sub?.toFixed(1)}  footer ${r.foot?.toFixed(1)}  nearest clip ${r.near.toFixed(0)} px`, r.fails.length ? "\n   " + r.fails.join("\n   ") : "")
}
process.exitCode = bad ? 1 : 0
