// Side-by-side image of the folder cover, before | after, from the closed screenshots of two shots-03.mjs runs:
//   node scripts/cover-pair.mjs before after   -> reports/03-measure/cover-<device>.png
import sharp from "sharp"
import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
const [a, b] = process.argv.slice(2)
const root = fileURLToPath(new URL("../reports/03-measure/", import.meta.url))
const areas = JSON.parse(readFileSync(root + b + "/areas.json", "utf8"))
for (const dev of ["desktop", "mac", "iphone"]) {
  const ar = areas[dev + "-closed"]
  const k = ar.dpr, c = ar.cover, pad = 40
  // the cover with some of the folder and clips around it, at about the same size for every device
  const r = { left: Math.round((c.x - pad) * k), top: Math.round((c.y - pad) * k), width: Math.round((c.w + pad * 2) * k), height: Math.round((c.h + pad * 2) * k) }
  const W = Math.round((dev === "iphone" ? 390 : 1440) * k), H = Math.round((dev === "iphone" ? 844 : 900) * k)
  r.left = Math.max(0, r.left)
  r.top = Math.max(0, r.top)
  r.width = Math.min(W - r.left, r.width)
  r.height = Math.min(H - r.top, r.height)
  const h = 700
  const w = Math.round((r.width * h) / r.height)
  const one = (l) => sharp(`${root}${l}/${dev}-closed.png`).extract(r).resize(w, h).png().toBuffer()
  const label = (t, x) => `<text x="${x}" y="34" font-family="Segoe UI,Arial" font-size="24" fill="#dff3f6">${t}</text>`
  const g = 20, head = 50
  await sharp({ create: { width: w * 2 + g * 3, height: h + head + g, channels: 3, background: "#1a1c1c" } })
    .composite([
      { input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2 + g * 3}" height="${head}">${label(dev + ": " + a, g)}${label(b, w + g * 2)}</svg>`), left: 0, top: 0 },
      { input: await one(a), left: g, top: head },
      { input: await one(b), left: w + g * 2, top: head },
    ])
    .png()
    .toFile(`${root}cover-${dev}.png`)
  console.log(`${root}cover-${dev}.png`)
}
