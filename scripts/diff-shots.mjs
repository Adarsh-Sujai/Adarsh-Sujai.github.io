// Pixel-diffs the screenshots two runs share: node scripts/diff-shots.mjs before after
// A bare label is a run in reports/01-measure/; "03-measure/after" names a run in another round.
// If the second run has an areas.json (scripts/shots-03.mjs writes one), the diff is also split into the areas allowed
// to change (the folder cover, and outside the page's paper, where the frosted backdrop was) and everything else, with
// the pixels elsewhere over 4/255 listed as boxes, to find what changed.
import sharp from "sharp"
import { fileURLToPath } from "node:url"
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
const [a, b] = process.argv.slice(2)
const dir = (l) => fileURLToPath(new URL(`../reports/${l.includes("/") ? l : "01-measure/" + l}/`, import.meta.url))
const areas = existsSync(dir(b) + "areas.json") ? JSON.parse(readFileSync(dir(b) + "areas.json", "utf8")) : null
const summary = {}
// every screenshot the two runs share (diff images excluded)
const names = readdirSync(dir(a)).filter((f) => f.endsWith(".png") && !f.startsWith("diff-")).map((f) => f.slice(0, -4))
for (const name of names) {
  if (!existsSync(dir(a) + name + ".png") || !existsSync(dir(b) + name + ".png")) continue
  const A = await sharp(dir(a) + name + ".png").removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const B = await sharp(dir(b) + name + ".png").removeAlpha().raw().toBuffer()
  const { width, height } = A.info
  const ar = areas && areas[name]
  // allowed(x, y): inside the cover (2 px margin), or outside the paper
  const allowed = (x, y) => {
    if (!ar) return false
    const k = ar.dpr
    if (ar.cover) {
      const c = ar.cover
      if (x >= (c.x - 2) * k && x <= (c.x + c.w + 2) * k && y >= (c.y - 2) * k && y <= (c.y + c.h + 2) * k) return true
    }
    if (ar.paper) {
      const p = ar.paper
      if (x < (p.x - 1) * k || x > (p.x + p.w + 1) * k || y < (p.y - 1) * k || y > (p.y + p.h + 1) * k) return true
    }
    return false
  }
  const out = Buffer.alloc(width * height)
  let max = 0, over2 = 0, over8 = 0, sum = 0
  let emax = 0, eover4 = 0, en = 0
  const cell = 24 // elsewhere: pixels over 4/255, gathered into 24 px cells
  const cells = new Map()
  for (let i = 0, p = 0; i < A.data.length; i += 3, p++) {
    const d = Math.max(Math.abs(A.data[i] - B[i]), Math.abs(A.data[i + 1] - B[i + 1]), Math.abs(A.data[i + 2] - B[i + 2]))
    sum += d
    if (d > max) max = d
    if (d > 2) over2++
    if (d > 8) over8++
    out[p] = Math.min(255, d * 16)
    if (ar) {
      const x = p % width, y = (p / width) | 0
      if (!allowed(x, y)) {
        en++
        if (d > emax) emax = d
        if (d > 4) {
          eover4++
          const key = ((x / cell) | 0) + "," + ((y / cell) | 0)
          cells.set(key, Math.max(cells.get(key) || 0, d))
        }
      }
    }
  }
  await sharp(out, { raw: { width, height, channels: 1 } }).png().toFile(dir(b) + "diff-" + name + ".png")
  const n = width * height
  let line = `${name.padEnd(15)} max ${String(max).padStart(3)}  mean ${(sum / n).toFixed(3)}  >2: ${((over2 / n) * 100).toFixed(2)}%  >8: ${((over8 / n) * 100).toFixed(3)}%`
  summary[name] = { max, mean: +(sum / n).toFixed(3), over2: +((over2 / n) * 100).toFixed(2) }
  if (ar) {
    line += `   | elsewhere: max ${String(emax).padStart(3)}  >4: ${((eover4 / en) * 100).toFixed(3)}% (${eover4} px)`
    summary[name].elsewhere = { max: emax, over4px: eover4, over4: +((eover4 / en) * 100).toFixed(3) }
    summary[name].cells = [...cells].sort((p, q) => q[1] - p[1]).slice(0, 30).map(([k, v]) => k.split(",").map((t) => +t * cell).concat(v))
  }
  console.log(line)
}
writeFileSync(dir(b) + "diff-summary.json", JSON.stringify(summary, null, 1))
