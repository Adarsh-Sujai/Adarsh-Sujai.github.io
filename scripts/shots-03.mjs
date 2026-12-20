// Round 03 screenshots: the first screen with the folder closed (and tilted, with a mouse), the folder open, and three
// scroll points further down. The page itself doesn't scroll (the folder fills the screen), so the scroll points are
// in the Projects page, the one long page.
//   node scripts/shots-03.mjs <label> [url]         -> reports/03-measure/<label>/<device>-<point>.png
//   ONLY=desktop|mac|iphone runs one device.
// Devices: desktop = Edge 1440x900 @1x; mac = WebKit 1440x900 @2x (stand-in for Mac Safari); iphone = Edge with
// phone emulation 390x844 @3x and touch (Playwright's Windows WebKit doesn't draw backdrop-filter, so it can't show
// what the old frosted cover looked like on an iPhone).
import { chromium, webkit } from "playwright-core"
import { mkdir, writeFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"

const label = process.argv[2] || "run"
const url = (process.argv[3] || "http://localhost:4179/").replace(/#.*$/, "")
const only = process.env.ONLY || ""
const extraCss = process.env.CSS || "" // CSS injected into the page, for A/B tests without a rebuild
const out = fileURLToPath(new URL(`../reports/03-measure/${label}/`, import.meta.url))
await mkdir(out, { recursive: true })
const areas = {}

const DEVICES = {
  desktop: { type: chromium, launch: { channel: "msedge" }, ctx: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, mouse: true },
  mac: { type: webkit, launch: {}, ctx: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }, mouse: true },
  iphone: { type: chromium, launch: { channel: "msedge" }, ctx: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, mouse: false },
}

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

// every image on the page that is in view has loaded and decoded
const imagesIn = (page) =>
  page.evaluate(async () => {
    const vis = [...document.images].filter((i) => {
      const r = i.getBoundingClientRect()
      return r.bottom > 0 && r.top < innerHeight && r.width > 0
    })
    await Promise.all(vis.map((i) => (i.complete ? i.decode().catch(() => 0) : new Promise((d) => ((i.onload = d), (i.onerror = d))))))
    return vis.length
  })

export async function points(page, dev, cb) {
  await page.goto(url)
  if (extraCss) await page.addStyleTag({ content: extraCss })
  await page.waitForSelector(".ffl-rig[style*='visible']")
  await page.evaluate(() => document.fonts.ready.then(() => 1))
  await page.waitForTimeout(400)
  await still(page)
  await cb("closed")
  if (dev.mouse) {
    const box = await page.locator(".ffl-shell").boundingBox()
    await page.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.2, { steps: 8 })
    await page.waitForTimeout(300)
    await still(page)
    await cb("tilted")
    await page.mouse.move(2, 2)
    await page.waitForTimeout(300)
    await still(page)
  }
  await page.focus(".ffl-hint")
  await page.keyboard.press("Enter")
  await page.waitForTimeout(500)
  await still(page)
  await page.waitForTimeout(300)
  await cb("open")
  // the Projects page, straight from its link
  await page.goto(url + "#projects")
  if (extraCss) await page.addStyleTag({ content: extraCss })
  await page.waitForSelector(".fp-scroll")
  await page.waitForTimeout(1200)
  for (let k = 1; k <= 3; k++) {
    await page.evaluate((k) => {
      const s = document.querySelector(".fp-scroll")
      s.scrollTop = Math.round(s.clientHeight * 0.9 * k)
    }, k)
    await page.waitForTimeout(500)
    await imagesIn(page)
    await page.waitForTimeout(300)
    await cb("scroll" + k)
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  for (const [name, dev] of Object.entries(DEVICES)) {
    if (only && only !== name) continue
    const browser = await dev.type.launch({ ...dev.launch, headless: true })
    const page = await (await browser.newContext(dev.ctx)).newPage()
    await points(page, dev, async (pt) => {
      await page.screenshot({ path: `${out}${name}-${pt}.png` })
      // where the frosted panels are, in CSS px: the cover (closed: the whole cover; open: the cover lying open) and
      // the dialog's paper (everything outside it is the frosted backdrop)
      areas[`${name}-${pt}`] = {
        dpr: dev.ctx.deviceScaleFactor,
        ...(await page.evaluate(() => {
          const box = (sel) => {
            const e = document.querySelector(sel)
            if (!e) return null
            const r = e.getBoundingClientRect()
            return { x: r.x, y: r.y, w: r.width, h: r.height }
          }
          return { cover: document.querySelector(".fp-paper") ? null : box(".ffl-cover"), paper: box(".fp-paper") }
        })),
      }
      console.log(label, name, pt)
    })
    await browser.close()
  }
  await writeFile(out + "areas.json", JSON.stringify(areas, null, 2))
}
