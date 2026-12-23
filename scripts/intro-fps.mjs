// Round 05: frame times during the opening. node scripts/intro-fps.mjs <url of a production build> [runs]
import { chromium } from "playwright-core"
const url = process.argv[2] || "http://localhost:4188/"
const runs = Number(process.argv[3]) || 3
const D = { viewport: { width: 1440, height: 900 } }
const P = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 }
for (const [name, opt, cpu] of [["desktop", D, 1], ["desktop 4x", D, 4], ["phone 4x", P, 4]])
  for (let i = 0; i < runs; i++) {
    const browser = await chromium.launch({ channel: "msedge" }) // a fresh browser: nothing cached, like a first visit
    const page = await (await browser.newContext(opt)).newPage()
    const cdp = await page.context().newCDPSession(page)
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu })
    await page.addInitScript(() => {
      window.__f = []
      let last = 0
      const f = (now) => {
        const a = document.querySelector(".ffl-hint")?.getAnimations().find((x) => x.effect.getKeyframes()[0].opacity === "0")
        const on = !!document.querySelector(".ffl-intro")
        const up = document.querySelector(".ffl-veil")?.style.display === "none"
        if (up && !window.__t0) window.__t0 = now
        if ((up && a) || (window.__f.length && !window.__end)) window.__f.push([Math.round(a ? a.currentTime / a.playbackRate : -1), +(now - last).toFixed(1)])
        if (window.__f.length && !on) window.__end = (window.__end || 0) + 1
        last = now
        if ((window.__end || 0) < 30) { if (window.__end) window.__f.push([-1, 0]); requestAnimationFrame(f) } else window.__done = 1
      }
      requestAnimationFrame(f)
    })
    await page.goto(url)
    await page.waitForFunction(() => window.__done, null, { timeout: 20000 })
    const f = await page.evaluate(() => window.__f)
    const inside = f.slice(1).filter((x) => x[0] >= 0)
    const ms = inside.map((x) => x[1]).sort((a, b) => a - b)
    const sum = ms.reduce((a, b) => a + b, 0)
    console.log(name.padEnd(11), `clock starts ${await page.evaluate(() => Math.round(window.__t0))} ms after navigation;`, `${((ms.length / sum) * 1000).toFixed(0)} fps, worst ${ms.at(-1)} ms, over 32 ms:`, inside.filter((x) => x[1] > 32).map((x) => `${x[1]}@${x[0]}`).join(" ") || "none", "| at the end:", Math.max(0, ...f.filter((x) => x[0] < 0).map((x) => x[1])))
    await browser.close()
  }
