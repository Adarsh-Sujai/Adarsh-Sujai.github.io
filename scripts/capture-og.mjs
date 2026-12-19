// Captures the /?og scene from the running dev server into public/og-image.png. Run: npm run og
// Needs the dev server (npm run dev) and Microsoft Edge or Chrome; no browser is downloaded.
import { fileURLToPath } from "node:url"
import { chromium } from "playwright-core"

const url = process.argv[2] || "http://localhost:5179/?og"
const out = fileURLToPath(new URL("../public/og-image.png", import.meta.url))
let browser
for (const channel of ["msedge", "chrome"]) {
  try {
    browser = await chromium.launch({ channel })
    break
  } catch {}
}
if (!browser) throw new Error("Couldn't start Edge or Chrome")
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
await page.goto(url, { waitUntil: "networkidle" })
await page.waitForSelector(".og .ffl-rig[style*='visible']")
await page.evaluate(() => document.fonts.ready)
await page.waitForTimeout(800)
await page.screenshot({ path: out, clip: { x: 0, y: 0, width: 1200, height: 630 } })
await browser.close()
console.log("og-image.png written")
