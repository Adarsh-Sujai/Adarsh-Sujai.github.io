// Round 06: the site with the keyboard only, and the smoothness of hover and reversals. node scripts/keyboard-check.mjs [url]
import { chromium } from "playwright-core"
const url = process.argv[2] || "http://localhost:5179/"
const browser = await chromium.launch({ channel: "msedge" })
let bad = 0
const say = (ok, what, note = "") => { if (!ok) bad++; console.log(ok ? "ok  " : "FAIL", what, note) }
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage()
const errors = []
page.on("pageerror", (e) => errors.push(String(e)))
await page.addInitScript(() => sessionStorage.setItem("intro-seen", "1"))
await page.goto(url, { waitUntil: "networkidle" })
const at = () => page.evaluate(() => { const e = document.activeElement; const c = getComputedStyle(e); return { cls: String(e.className), label: e.getAttribute("aria-label") || e.textContent.trim().slice(0, 40), ring: c.outlineStyle !== "none" && parseFloat(c.outlineWidth) >= 1 } })
const isOpen = () => page.evaluate(() => document.querySelector(".ffl-root").classList.contains("ffl-open"))
const rest = () => page.waitForFunction(() => !document.querySelector("[data-moving]"))
await page.keyboard.press("Tab")
let f = await at()
say(f.cls.includes("ffl-hint") && f.ring, "Tab reaches the hint, ring visible", f.label)
await page.keyboard.press("Enter")
say(await isOpen(), "Enter opens the folder")
await page.waitForTimeout(100); await rest()
const seen = []
for (let i = 0; i < 4; i++) { await page.keyboard.press("Shift+Tab"); f = await at(); seen.push(f) }
say(seen.every((x) => x.cls.includes("ffl-in") && x.ring), "each print can be reached, ring visible", seen.map((x) => x.label.split(".")[0]).join(" | "))
await page.keyboard.press("Enter")
await page.waitForSelector(".fp-paper")
await page.waitForTimeout(900)
f = await page.evaluate(() => !!document.activeElement.closest(".fp-root"))
say(f, "Enter opens the print and focus moves into the page")
for (let i = 0; i < 30; i++) await page.keyboard.press("Tab")
say(await page.evaluate(() => !!document.activeElement.closest(".fp-root")), "Tab stays inside the page")
await page.keyboard.press("Escape")
await page.waitForFunction(() => !document.querySelector(".fp-paper"))
await page.waitForTimeout(100)
f = await at()
say(f.cls.includes("ffl-in") && f.ring && (await isOpen()), "Escape closes the page, focus back on the print", f.label)
await page.keyboard.press("Escape")
say(!(await isOpen()), "Escape closes the folder")
await page.waitForTimeout(100); await rest()
f = await at()
say(f.cls.includes("ffl-hint") && f.ring, "focus is then on the hint, ring visible")

// hover, left halfway: the clip and prints never jump
const hover = await page.evaluate(async () => {
  const shell = document.querySelector(".ffl-shell"), clip = document.querySelector(".ffl-bclip"), print = document.querySelectorAll(".ffl-sheet")[3]
  const ang = () => +clip.style.transform.match(/rotate\((-?[\d.]+)/)[1]
  const y = () => +print.style.transform.match(/translate3d\([^,]+, ?(-?[\d.]+)/)[1]
  const y0 = y()
  const go = (type) => shell.dispatchEvent(new PointerEvent(type === "in" ? "pointerover" : "pointerout", { bubbles: true, pointerType: "mouse", relatedTarget: document.body }))
  let maxA = 0, maxY = 0, stepA = 0, stepY = 0, pa = ang(), py = y0
  const run = async (ms) => { const t = performance.now(); while (performance.now() - t < ms) { await new Promise(requestAnimationFrame); const a = ang(), v = y(); stepA = Math.max(stepA, Math.abs(a - pa)); stepY = Math.max(stepY, Math.abs(v - py)); pa = a; py = v; maxA = Math.max(maxA, a); maxY = Math.max(maxY, y0 - v) } }
  go("in"); await run(90); const half = pa; go("out"); await run(700); const back = [pa, y0 - py]
  go("in"); await run(900)
  return { half, back, full: pa, up: y0 - py, stepA, stepY }
})
say(hover.full > 2 && hover.full < 3 && Math.abs(hover.back[0]) < 0.05 && Math.abs(hover.back[1]) < 0.5 && hover.stepA < 0.5, "hover loosens the clip and leaves cleanly", `clip ${hover.full.toFixed(1)}deg, prints up ${hover.up.toFixed(0)}px; left at ${hover.half.toFixed(1)}deg it went back to ${hover.back[0].toFixed(2)}; biggest step ${hover.stepA.toFixed(2)}deg / ${hover.stepY.toFixed(1)}px`)
say(!errors.length, "no page errors", errors.join(" | "))
await browser.close()
process.exitCode = bad ? 1 : 0
