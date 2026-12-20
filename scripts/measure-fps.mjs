// Measures frame pacing of the first section (the frosted folder) and takes at-rest screenshots.
// Run against a served build:  npm run build && npx vite preview --port 4179 --strictPort
// then:  node scripts/measure-fps.mjs <label> [url]     (default url http://localhost:4179/)
// Writes reports/01-measure/<label>/results.json (or reports/$OUT/<label>/) and screenshots next to it.
import { chromium, webkit } from "playwright-core"
import { mkdir, writeFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"

const label = process.argv[2] || "run"
const url = process.argv[3] || "http://localhost:4179/"
const runs = Number(process.env.RUNS || 3) // RUNS=0 only takes the screenshots
const throttle = Number(process.env.THROTTLE || 4) // desktop CPU slow-down
const only = process.env.ONLY || "" // "desktop" or "phone" to run one side
const extraCss = process.env.CSS || ""
// MAC=webkit runs the desktop cases in WebKit at 1440x900 @2x (the Mac Safari stand-in; no CPU slow-down there)
const mac = process.env.MAC === "webkit"
const takeShots = process.env.SHOTS !== "0" // SHOTS=0 skips the at-rest screenshots // extra CSS injected into every page, for A/B tests without a rebuild
const outDir = fileURLToPath(new URL(`../reports/${process.env.OUT || "01-measure"}/${label}/`, import.meta.url)) // OUT=02-measure for a later round
await mkdir(outDir, { recursive: true })

// rAF loop in the page: records the gap between frames for `ms`
const record = (page, ms) =>
  page.evaluate(
    (ms) =>
      new Promise((done) => {
        const gaps = []
        let last = 0
        const t0 = performance.now()
        const f = (now) => {
          if (last) gaps.push(now - last)
          last = now
          if (now - t0 < ms) requestAnimationFrame(f)
          else done(gaps)
        }
        requestAnimationFrame(f)
      }),
    ms,
  )

function stats(gaps) {
  const s = [...gaps].sort((a, b) => a - b)
  const sum = gaps.reduce((a, b) => a + b, 0)
  const q = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))]
  return {
    fps: +(gaps.length / (sum / 1000)).toFixed(1),
    median: +q(0.5).toFixed(1),
    p95: +q(0.95).toFixed(1),
    worst: +s[s.length - 1].toFixed(1),
    over20: gaps.filter((g) => g > 20).length,
    frames: gaps.length,
  }
}

const settle = (page, ms) => page.waitForTimeout(ms)

// idle: frame gaps over 2 s with nothing moving, and how many rAF callbacks the page itself scheduled meanwhile
// (wraps requestAnimationFrame; the recorder's own callbacks are not counted)
const idle = (page) =>
  page.evaluate(
    () =>
      new Promise((done) => {
        const orig = window.requestAnimationFrame
        let pageCalls = 0
        window.requestAnimationFrame = (cb) => (pageCalls++, orig(cb))
        const gaps = []
        let last = 0
        const t0 = performance.now()
        const f = (now) => {
          if (last) gaps.push(now - last)
          last = now
          if (now - t0 < 2000) orig(f)
          else {
            window.requestAnimationFrame = orig
            done({ gaps, pageCalls })
          }
        }
        orig(f)
      }),
  ).then(({ gaps, pageCalls }) => ({ ...stats(gaps), pageRaf: pageCalls }))
const ready = (page) => (extraCss ? page.addStyleTag({ content: extraCss }) : Promise.resolve()).then(() => page.waitForSelector(".ffl-rig[style*='visible']").then(() => page.evaluate(() => document.fonts.ready.then(() => 1))))

// waits until nothing in the folder has moved for 600 ms
const still = (page) =>
  page.evaluate(
    () =>
      new Promise((done) => {
        const snap = () => [...document.querySelectorAll(".ffl-shell,.ffl-shell [style]")].map((e) => e.getAttribute("style")).join("|")
        let prev = snap()
        let since = performance.now()
        const f = () => {
          const cur = snap()
          if (cur !== prev) {
            prev = cur
            since = performance.now()
          }
          if (performance.now() - since > 600 && !document.querySelector("[data-moving]")) done(1)
          else requestAnimationFrame(f)
        }
        requestAnimationFrame(f)
      }),
  )

// at-rest screenshots in a hidden browser (so the real mouse can't tilt the folder), opened from the keyboard (no pointer)
async function shots(type, launch, ctxOpts, prefix) {
  const browser = await type.launch({ ...launch, headless: true })
  const page = await (await browser.newContext(ctxOpts)).newPage()
  await page.goto(url)
  await ready(page)
  await still(page)
  await page.screenshot({ path: outDir + prefix + "-closed.png" })
  if (prefix === "desktop") {
    // tilted and lifted: mouse held still over the upper right of the folder
    const box = await page.locator(".ffl-shell").boundingBox()
    await page.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.2, { steps: 8 })
    await page.waitForTimeout(300)
    await still(page)
    await page.screenshot({ path: outDir + prefix + "-tilted.png" })
    await page.mouse.move(2, 2)
    await page.waitForTimeout(300)
    await still(page)
  }
  await page.focus(".ffl-hint")
  await page.keyboard.press("Enter")
  await page.waitForTimeout(500)
  await still(page)
  await page.screenshot({ path: outDir + prefix + "-open.png" })
  await browser.close()
}

async function desktop() {
  const browser = mac ? await webkit.launch({ headless: false }) : await chromium.launch({
    channel: "msedge",
    headless: false,
    args: ["--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--disable-background-timer-throttling", "--window-position=0,0"],
  })
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: mac ? 2 : 1 })
  const page = await ctx.newPage()
  const cdp = mac ? null : await ctx.newCDPSession(page)
  const out = { idle: [], tilt: [], open: [], close: [] }

  for (let r = 0; r < runs; r++) {
    await page.goto(url)
    await ready(page)
    await settle(page, 1000)
    if (cdp) await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle })
    // 0. idle: nothing moving for 2 s, plus how many frames the page's own loop asked for meanwhile
    out.idle.push(await idle(page))
    const box = await page.locator(".ffl-shell").boundingBox()
    const cx = box.x + box.width / 2
    const cy = box.y + box.height / 2
    const rad = Math.min(box.width, box.height) * 0.35
    await page.mouse.move(cx + rad, cy)
    await settle(page, 600)
    // 1. slow circle over the folder for 3 s
    const rec = record(page, 3000)
    const t0 = Date.now()
    while (Date.now() - t0 < 3000) {
      const a = ((Date.now() - t0) / 3000) * Math.PI * 2
      await page.mouse.move(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad)
      await page.waitForTimeout(16)
    }
    out.tilt.push(stats(await rec))
    // 2. open, then close
    await settle(page, 800)
    let rec2 = record(page, 2500)
    await page.click(".ffl-hint")
    out.open.push(stats(await rec2))
    await settle(page, 1500)
    rec2 = record(page, 2500)
    await page.click(".ffl-hint")
    out.close.push(stats(await rec2))
    if (cdp) await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 })
  }
  await browser.close()
  return out
}

// PHONE=edge measures the phone in Edge with phone emulation and the CPU slowed by THROTTLE, because Playwright's
// Windows WebKit paints in software (about 5 fps at iPhone density whatever the page does) and doesn't draw the blur
const phoneEdge = process.env.PHONE === "edge"
async function phone() {
  const browser = phoneEdge
    ? await chromium.launch({ channel: "msedge", headless: false, args: ["--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--disable-background-timer-throttling", "--window-position=0,0"] })
    : await webkit.launch({ headless: false })
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true })
  const page = await ctx.newPage()
  const cdp = phoneEdge ? await ctx.newCDPSession(page) : null
  const out = { idle: [], open: [], close: [] }

  for (let r = 0; r < runs; r++) {
    await page.goto(url)
    await ready(page)
    await settle(page, 1000)
    if (cdp) await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle })
    out.idle.push(await idle(page))
    let rec = record(page, 2500)
    await page.tap(".ffl-hint")
    out.open.push(stats(await rec))
    await settle(page, 1500)
    rec = record(page, 2500)
    await page.tap(".ffl-hint")
    out.close.push(stats(await rec))
  }
  await browser.close()
  return out
}

// median of each figure across runs
function merge(list) {
  if (!list.length) return { fps: 0, median: 0, p95: 0, worst: 0, over20: 0, frames: 0 }
  const keys = Object.keys(list[0])
  const o = {}
  for (const k of keys) {
    const v = list.map((x) => x[k]).sort((a, b) => a - b)
    o[k] = v[Math.floor(v.length / 2)]
  }
  return o
}

const none = { idle: [], tilt: [], open: [], close: [] }
if (takeShots && only !== "phone") await shots(chromium, { channel: "msedge" }, { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, "desktop")
if (takeShots && only !== "desktop") await shots(webkit, {}, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, "phone")
const d = only === "phone" ? none : await desktop()
const p = only === "desktop" ? none : await phone()
const results = {
  label,
  url,
  runs,
  throttle,
  css: extraCss,
  mac,
  desktop: { idle: merge(d.idle), tilt: merge(d.tilt), open: merge(d.open), close: merge(d.close) },
  phone: { idle: merge(p.idle), open: merge(p.open), close: merge(p.close) },
  raw: { desktop: d, phone: p },
}
await writeFile(outDir + "results.json", JSON.stringify(results, null, 2))
const row = (name, s) => console.log(name.padEnd(22), `fps ${String(s.fps).padStart(6)}  med ${String(s.median).padStart(5)}  p95 ${String(s.p95).padStart(6)}  worst ${String(s.worst).padStart(7)}  >20ms ${s.over20}/${s.frames}` + (s.pageRaf !== undefined ? `  page rAF ${s.pageRaf}` : ""))
const dl = mac ? "WebKit 2x" : `${throttle}x CPU`
row(`desktop idle (${dl})`, results.desktop.idle)
row(`desktop tilt (${dl})`, results.desktop.tilt)
row(`desktop open (${dl})`, results.desktop.open)
row(`desktop close (${dl})`, results.desktop.close)
const ph = phoneEdge ? `Edge ${throttle}x` : "WebKit"
row(`phone idle (${ph})`, results.phone.idle)
row(`phone open (${ph})`, results.phone.open)
row(`phone close (${ph})`, results.phone.close)
