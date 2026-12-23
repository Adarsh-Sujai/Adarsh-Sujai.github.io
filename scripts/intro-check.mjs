// Round 07: behaviour of the opening. node scripts/intro-check.mjs [url]
import { chromium } from "playwright-core"
import sharp from "sharp"
const url = process.argv[2] || "http://localhost:5179/"
const browser = await chromium.launch({ channel: "msedge" })
let bad = 0
const say = (ok, what, note = "") => { if (!ok) bad++; console.log(ok ? "ok  " : "FAIL", what, note) }
const D = { viewport: { width: 1440, height: 900 } }
const P = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }
const errors = []
const open = async (opt, hash = "") => {
  const page = await (await browser.newContext(opt)).newPage()
  page.on("pageerror", (e) => errors.push(String(e)))
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()))
  await page.goto(url + hash)
  return page
}
const started = (page) => page.waitForFunction(() => document.querySelector(".ffl-veil")?.style.display === "none")
const freeze = async (page) => {
  await started(page)
  await page.evaluate(() => { window.__i = document.getAnimations().filter((a) => !(a instanceof CSSTransition)); __i.forEach((a) => a.pause()) })
  await page.waitForLoadState("networkidle")
}
const seek = (page, t) => page.evaluate((t) => { __i.forEach((a) => (a.currentTime = t)); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))) }, t)
const raw = async (buf) => (await sharp(buf).removeAlpha().raw().toBuffer())
const diff = (a, b, over) => { let n = 0; for (let i = 0; i < a.length; i += 3) if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) > over) n++; return n }
// the same picture apart from edge smoothing (moving layers are drawn a little softer): both are averaged over 3x3 pixels
const soft = async (buf) => { const { width, height } = await sharp(buf).metadata(); return sharp(buf).removeAlpha().resize(Math.round(width / 3), Math.round(height / 3), { kernel: "linear" }).raw().toBuffer() }
const isOver = (page) => page.waitForFunction(() => !document.querySelector(".ffl-intro"), null, { timeout: 5000, polling: "raf" })
const state = (page) => page.evaluate(() => ({ intro: !!document.querySelector(".ffl-intro"), open: document.querySelector(".ffl-root").classList.contains("ffl-open") }))

const frames = async (name, opt, rate) => {
  const page = await open(opt)
  await freeze(page)
  // it starts on the plain dark stage (#090a08), and the first pieces come in at once
  const shown = async (ms) => { await seek(page, ms * rate); const px = await raw(await page.screenshot()); let n = 0; for (let i = 0; i < px.length; i += 3) if (Math.max(Math.abs(px[i] - 9), Math.abs(px[i + 1] - 10), Math.abs(px[i + 2] - 8)) > 3) n++; return n }
  const empty = await shown(0), soon = await shown(100)
  say(empty === 0 && soon > 1000, name + ": starts empty, and something is in view by 100 ms", `${empty} pixels off the stage colour at 0 ms, ${soon} at 100 ms`)
  // the prints and all that is on them turned magenta: a single such pixel in any frame would be a spoiler
  await page.addStyleTag({ content: ".ffl-in,.ffl-in *{background:#f0f!important;color:#f0f!important;border-color:#f0f!important}" })
  const pink = (px) => { let n = 0; for (let i = 0; i < px.length; i += 3) if (px[i] - px[i + 1] > 60 && px[i + 2] - px[i + 1] > 60) n++; return n }
  // nothing may stand still before the end, no print may show, and the lettering only ever sits on the cover
  let prev = null, least = Infinity, at = 0, spoiled = 0, own = 0, early = 0, seen = -1
  for (let t = 0; t <= 3100; t += 50) {
    await seek(page, t)
    const s = await page.evaluate(() => ({
      own: document.querySelector(".ffl-face").getAnimations({ subtree: true }).length,
      face: +getComputedStyle(document.querySelector(".ffl-face")).opacity,
      turn: +document.querySelector(".ffl-cover").style.transform.match(/-?[\d.]+/)[0],
    }))
    own += s.own
    if (s.face && s.turn <= -90) early++
    if (s.face && seen < 0) seen = t
    const cur = await raw(await page.screenshot())
    spoiled += pink(cur)
    if (prev) { const n = diff(prev, cur, 6); if (n < least) { least = n; at = t } }
    prev = cur
  }
  say(spoiled === 0, name + ": no print shows in any frame")
  say(own === 0 && early === 0, name + ": the lettering has no animation of its own", `first seen at ${Math.round(seen / rate)} ms, as the cover passes edge-on`)
  say(least > 150, name + ": always something moving", `quietest 50 ms ends at ${Math.round(at / rate)} ms: ${least} pixels change`)
  await seek(page, 3199.9)
  const lastShot = await page.screenshot()
  await page.evaluate(() => __i.forEach((a) => a.play()))
  await isOver(page)
  for (let i = 0; i < 8; i++) spoiled += pink(await raw(await page.screenshot()))
  say(spoiled === 0, name + ": nor once it is over")
  await page.waitForTimeout(500)
  const after = await raw(await page.screenshot())
  await page.reload({ waitUntil: "networkidle" })
  await page.waitForTimeout(500)
  say(!(await state(page)).intro, name + ": a reload doesn't replay it")
  const plainShot = await page.screenshot()
  const plain = await raw(plainShot)
  const moved = diff(await soft(lastShot), await soft(plainShot), 32)
  // (edges settle by a fraction of a pixel when the browser stops animating a layer, hence not exactly 0)
  say(moved <= 100 && diff(after, plain, 2) === 0, name + ": ends on the plain page", `last frame ${moved} of ${Math.round(plain.length / 27)} places differ; after it ${diff(after, plain, 2)} pixels by over 2/255`)
  await page.context().close()
}
const press = async (name, opt, ms, x, y, how = "mouse") => {
  const page = await open(opt)
  await started(page)
  await page.evaluate(() => {
    // how long until the closed folder is all there, measured in the page
    const t = (window.__t = {})
    const start = () => { t.from ??= performance.now() }
    for (const k of ["pointerdown", "keydown", "wheel"]) window.addEventListener(k, start, true)
    const f = () => {
      if (t.from && !document.querySelector(".ffl-intro") && !document.getAnimations().some((a) => !(a instanceof CSSTransition))) t.took = performance.now() - t.from
      else requestAnimationFrame(f)
    }
    f()
  })
  await page.waitForFunction((ms) => { const a = document.querySelector(".ffl-hint").getAnimations()[0]; return !a || a.currentTime / a.playbackRate >= ms }, ms, { polling: "raf" })
  if (how === "tap") await page.touchscreen.tap(x, y)
  else if (how === "wheel") await page.mouse.wheel(0, 50)
  else if (how === "double") await page.mouse.dblclick(x, y)
  else if (how === "mouse") await page.mouse.click(x, y)
  else await page.keyboard.press(how)
  await page.waitForFunction(() => window.__t.took)
  const took = await page.evaluate(() => window.__t.took)
  await page.waitForTimeout(500)
  const shut = !(await state(page)).open
  // and the next press works as usual
  if (how === "tap") await page.touchscreen.tap(195, 420)
  else await page.evaluate(() => document.querySelector(".ffl-hint").click())
  await page.waitForTimeout(100)
  const next = (await state(page)).open
  say(shut && next && took < 320, `${name} at ${ms} ms`, `${shut ? "stays shut" : "OPENED"}, folder there in ${Math.round(took)} ms${next ? "" : ", NEXT PRESS IGNORED"}`)
  await page.context().close()
}
const other = async () => {
  let page = await open(D)
  await started(page)
  await page.waitForTimeout(700)
  await page.setViewportSize({ width: 1100, height: 760 })
  await page.waitForTimeout(150)
  const t = await page.evaluate(() => document.querySelector(".ffl-hint").getAnimations()[0]?.currentTime)
  await isOver(page)
  await page.waitForTimeout(200)
  const a = await raw(await page.screenshot())
  await page.reload({ waitUntil: "networkidle" })
  await page.waitForTimeout(400)
  say(t > 600 && diff(a, await raw(await page.screenshot()), 2) === 0, "resize in mid-intro carries on and ends right", `clock at ${Math.round(t)} ms after it`)
  await page.context().close()

  // a tab that is hidden: the page is told so (headless tabs are never really hidden)
  const ctx = await browser.newContext(D)
  await ctx.addInitScript(() => { window.__h = true; Object.defineProperty(document, "hidden", { get: () => window.__h }) })
  page = await ctx.newPage()
  await page.goto(url)
  await page.waitForTimeout(1200)
  const waits = await page.evaluate(() => !document.querySelector(".ffl-hint").getAnimations().length)
  const show = (h) => page.evaluate((h) => { window.__h = h; document.dispatchEvent(new Event("visibilitychange")) }, h)
  const clock = () => page.evaluate(() => document.querySelector(".ffl-hint").getAnimations()[0]?.currentTime)
  await show(false)
  await page.waitForTimeout(600)
  await show(true)
  await page.waitForTimeout(100)
  const c1 = await clock()
  await page.waitForTimeout(500)
  const c2 = await clock()
  await show(false)
  await isOver(page)
  say(waits && c1 > 300 && c1 < 2500 && c1 === c2, "hidden tab: waits, pauses, carries on", `held at ${Math.round(c1)} ms`)
  await ctx.close()

  page = await (await browser.newContext({ ...D, reducedMotion: "reduce" })).newPage()
  await page.addInitScript(() => {
    const real = Element.prototype.animate
    window.__made = []
    Element.prototype.animate = function (k, t) { window.__made.push(Object.keys(k[0]).join() + " " + t.duration); return real.call(this, k, t) }
  })
  await page.goto(url)
  await page.waitForFunction(() => window.__made.length && !document.querySelector(".ffl-intro"))
  const r = await page.evaluate(() => window.__made)
  say(r.length === 3 && r.every((x) => x === "opacity 300"), "reduced motion: one 0.3 s fade", r.join(", "))
  await page.context().close()

  page = await open(D, "#projects")
  await page.waitForTimeout(800)
  const s = await state(page)
  say(!s.intro && s.open && !!(await page.$(".fp-paper")), "/#projects: no intro, page open")
  await page.context().close()

  page = await open(D)
  await started(page)
  await page.waitForTimeout(500)
  await page.evaluate(() => { location.hash = "#about" })
  await isOver(page)
  await page.waitForTimeout(500)
  say((await state(page)).open && !!(await page.$(".fp-paper")), "a #link in mid-intro opens its page")
  await page.context().close()

  // storage blocked: no intro, page works
  page = await (await browser.newContext(D)).newPage()
  await page.addInitScript(() => Object.defineProperty(window, "sessionStorage", { get() { throw new Error("blocked") } }))
  await page.goto(url)
  await page.waitForTimeout(500)
  say(!(await state(page)).intro, "storage blocked: straight to the folder")
}
await Promise.all([frames("desktop", D, 1), frames("phone", P, 3200 / 2600), other()])
const jobs = []
for (const ms of [100, 700, 1500, 2000, 2400, 2900]) jobs.push(["folder", D, ms, 720, 450])
for (const ms of [500, 1900]) jobs.push(["phone, folder", P, ms, 195, 420, "tap"])
jobs.push(["double click", D, 900, 720, 450, "double"], ["hint", D, 900, 720, 859], ["Enter", D, 700, 0, 0, "Enter"], ["Space", D, 700, 0, 0, " "], ["scroll", D, 700, 0, 0, "wheel"])
for (let i = 0; i < jobs.length; i += 3) await Promise.all(jobs.slice(i, i + 3).map((j) => press(...j)))
say(!errors.length, "no page or console errors", errors.join(" | "))
await browser.close()
process.exitCode = bad ? 1 : 0
