// Estimates GPU layer memory with Chromium's LayerTree (Edge through CDP), at iPhone size: 390x844 @3x with touch.
//   node scripts/layer-memory.mjs <label> [url]   -> reports/03-measure/<label>/layers.json, and a table on stdout
// Points: the first screen with the folder closed, the folder open, and three scroll points in the Projects page
// (the page itself doesn't scroll).
// Memory per layer = width x height x 4 bytes, for layers that draw content. Whether LayerTree's sizes are CSS or
// device pixels is checked first with a test element of a known size, and DPR^2 is applied only for CSS pixels.
import { chromium } from "playwright-core"
import { mkdir, writeFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import { points } from "./shots-03.mjs"

const label = process.argv[2] || "run"
const url = (process.argv[3] || "http://localhost:4179/").replace(/#.*$/, "")
const out = fileURLToPath(new URL(`../reports/03-measure/${label}/`, import.meta.url))
await mkdir(out, { recursive: true })
const DPR = 3

const browser = await chromium.launch({ channel: "msedge", headless: true })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: DPR, isMobile: true, hasTouch: true })
const page = await ctx.newPage()
const cdp = await ctx.newCDPSession(page)
let layers = []
cdp.on("LayerTree.layerTreeDidChange", (e) => {
  if (e.layers) layers = e.layers
})
await cdp.send("LayerTree.enable")

// The event only fires when the tree changes, and doesn't resend the tree on its own. So each reading adds a 1x1 px
// invisible composited box (a change), takes the tree that arrives, then removes the box; the box isn't counted.
const POKE = "__lt_poke"
const fresh = async () => {
  layers = []
  await cdp.send("LayerTree.disable").catch(() => 0)
  await cdp.send("LayerTree.enable")
  await page.evaluate((id) => {
    const d = document.createElement("div")
    d.id = id
    d.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;opacity:.01;will-change:transform;pointer-events:none"
    document.body.appendChild(d)
  }, POKE)
  // a screenshot makes the compositor produce a frame, which is when the tree is reported
  await page.screenshot()
  for (let i = 0; i < 30 && !layers.length; i++) await page.waitForTimeout(100)
  const got = layers
  await page.evaluate((id) => document.getElementById(id)?.remove(), POKE)
  await page.waitForTimeout(200)
  return got.filter((l) => !(l.width === 1 && l.height === 1))
}

// 1. units: a 100x50 CSS px composited box
await page.goto("about:blank")
await page.setContent("<div id=t style='position:absolute;left:10px;top:10px;width:100px;height:50px;background:red;will-change:transform'></div>")
const unitLayers = await fresh()
const { node } = await cdp.send("DOM.describeNode", { objectId: (await cdp.send("Runtime.evaluate", { expression: "document.getElementById('t')" })).result.objectId })
const testLayer = unitLayers.find((l) => l.backendNodeId === node.backendNodeId)
const unit = testLayer ? (testLayer.width === 100 ? "css" : testLayer.width === 100 * DPR ? "device" : "unknown(" + testLayer.width + ")") : "not found"
const scale = unit === "css" ? DPR * DPR : 1
console.log(`LayerTree units: a 100x50 CSS px box is reported as ${testLayer ? testLayer.width + "x" + testLayer.height : "?"} -> ${unit} pixels`)

const names = new Map()
async function describe(id) {
  if (!id) return "(no element)"
  if (names.has(id)) return names.get(id)
  let n = "?"
  try {
    const { node } = await cdp.send("DOM.describeNode", { backendNodeId: id })
    const cls = (node.attributes || []).reduce((a, v, i, arr) => (v === "class" ? arr[i + 1] : a), "")
    n = node.nodeName.toLowerCase() + (cls ? "." + cls.trim().split(/\s+/).join(".") : "")
  } catch {
    n = "#" + id
  }
  names.set(id, n)
  return n
}

const result = { label, url, unit, dpr: DPR, points: {} }
await points(page, { mouse: false }, async (pt) => {
  const ls = await fresh()
  const rows = []
  for (const l of ls) {
    if (!l.drawsContent) continue
    const mb = (l.width * l.height * 4 * scale) / 1048576
    rows.push({ el: await describe(l.backendNodeId), w: Math.round(l.width), h: Math.round(l.height), mb: +mb.toFixed(2), reasons: undefined, id: l.layerId })
  }
  rows.sort((a, b) => b.mb - a.mb)
  const total = rows.reduce((a, r) => a + r.mb, 0)
  result.points[pt] = { count: rows.length, totalMB: +total.toFixed(1), largest: rows[0], layers: rows }
  console.log(`${pt.padEnd(8)} layers ${String(rows.length).padStart(3)}  total ${total.toFixed(1).padStart(6)} MB  largest ${rows[0] ? rows[0].mb + " MB " + rows[0].el + " " + rows[0].w + "x" + rows[0].h : "-"}`)
  for (const r of rows.slice(1, 4)) console.log(`${"".padEnd(52)}${r.mb} MB ${r.el} ${r.w}x${r.h}`)
})
await writeFile(out + "layers.json", JSON.stringify(result, null, 2))
await browser.close()
