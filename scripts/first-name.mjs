// Round 06: how long the screen stays dark. Navigation to the first frame that shows part of the name.
//   node scripts/first-name.mjs <url of a production build> [runs]
import { chromium } from "playwright-core"
const url = process.argv[2] || "http://localhost:4179/"
const runs = Number(process.argv[3]) || 3
const D = { viewport: { width: 1440, height: 900 } }
const P = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 }
for (const [name, opt, cpu] of [["desktop", D, 1], ["desktop 4x", D, 4], ["phone 4x", P, 4]]) {
  const got = { first: [], repeat: [] }
  for (let i = 0; i < runs; i++) {
    const browser = await chromium.launch({ channel: "msedge" }) // a new profile: no files and no graphics programs cached
    const ctx = await browser.newContext(opt)
    for (const visit of ["first", "repeat"]) {
      const page = await ctx.newPage() // a new tab, so the opening plays again
      await (await ctx.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: cpu })
      await page.addInitScript(() => {
        const f = (now) => {
          const line = document.querySelector(".ffl-big>span>span")
          const up = document.querySelector(".ffl-veil")?.style.display === "none"
          if (up && line.getBoundingClientRect().top < line.parentElement.getBoundingClientRect().bottom) window.__name = now
          else requestAnimationFrame(f)
        }
        requestAnimationFrame(f)
      })
      await page.goto(url)
      await page.waitForFunction(() => window.__name)
      got[visit].push(Math.round(await page.evaluate(() => window.__name)))
      await page.waitForTimeout(400)
      await page.close()
    }
    await browser.close()
  }
  const med = (v) => [...v].sort((a, b) => a - b)[v.length >> 1]
  console.log(name.padEnd(11), `first visit ${med(got.first)} ms (${got.first.join(", ")})   repeat ${med(got.repeat)} ms (${got.repeat.join(", ")})`)
}
