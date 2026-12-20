// Phone screenshots of the folder: closed, mid-swing (opening) and open.
// Edge with phone emulation (Playwright's Windows WebKit doesn't draw backdrop-filter), on a fake clock so the
// mid-swing frame is the same every run.
//   node scripts/phone-shots.mjs <label> [url]        -> reports/02-measure/<label>/phone-*.png
//   node scripts/phone-shots.mjs --pair before after  -> reports/02-measure/phone-<state>.png, the two side by side
import { chromium } from "playwright-core"
import { mkdir } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import sharp from "sharp"

const root = fileURLToPath(new URL("../reports/02-measure/", import.meta.url))
const STATES = ["closed", "swing", "open"]
const SWING_MS = Number(process.env.SWING_MS || 250) // time after the tap for the mid-swing frame

if (process.argv[2] === "--pair") {
  const [a, b] = process.argv.slice(3)
  for (const st of STATES) {
    const A = sharp(`${root}${a}/phone-${st}.png`)
    const { width, height } = await A.metadata()
    const pad = 24, head = 70
    const label = (t, x) => `<text x="${x}" y="48" font-family="Segoe UI,Arial" font-size="36" fill="#dff3f6">${t}</text>`
    const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width * 2 + pad * 3}" height="${height + head + pad}">${label(a, pad)}${label(b, width + pad * 2)}</svg>`)
    await sharp({ create: { width: width * 2 + pad * 3, height: height + head + pad, channels: 3, background: "#1a1c1c" } })
      .composite([
        { input: svg, left: 0, top: 0 },
        { input: `${root}${a}/phone-${st}.png`, left: pad, top: head },
        { input: `${root}${b}/phone-${st}.png`, left: width + pad * 2, top: head },
      ])
      .png()
      .toFile(`${root}phone-${st}.png`)
    console.log(`${root}phone-${st}.png`)
  }
  process.exit(0)
}

const label = process.argv[2] || "run"
const url = process.argv[3] || "http://localhost:4179/"
const out = `${root}${label}/`
await mkdir(out, { recursive: true })
const browser = await chromium.launch({ channel: "msedge", headless: true })
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true })).newPage()
const T0 = new Date("2026-01-01T00:00:00Z").getTime()
await page.clock.install({ time: T0 })
await page.goto(url)
await page.waitForSelector(".ffl-rig[style*='visible']")
await page.clock.pauseAt(T0 + 60000) // paused: only runFor moves time on
await page.clock.runFor(3000)
await page.evaluate(() => document.fonts.ready.then(() => 1))
await page.waitForTimeout(300) // real time, so the screen catches up with the faked clock
await page.screenshot({ path: out + "phone-closed.png" })
await page.tap(".ffl-hint")
await page.clock.runFor(SWING_MS)
const angle = await page.evaluate(() => getComputedStyle(document.querySelector(".ffl-cover")).transform)
await page.waitForTimeout(300) // real time, so the screen catches up with the faked clock
await page.screenshot({ path: out + "phone-swing.png" })
await page.clock.runFor(4000)
await page.waitForTimeout(300) // real time, so the screen catches up with the faked clock
await page.screenshot({ path: out + "phone-open.png" })
await browser.close()
console.log(label, "swing cover transform:", angle)
