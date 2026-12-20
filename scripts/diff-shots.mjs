// Pixel-diffs the at-rest screenshots of two measure-fps runs: node scripts/diff-shots.mjs before after
import sharp from "sharp"
import { fileURLToPath } from "node:url"
const [a, b] = process.argv.slice(2)
// a bare label is a run in reports/01-measure/; "02-measure/after" names a run in another round
const dir = (l) => fileURLToPath(new URL(`../reports/${l.includes("/") ? l : "01-measure/" + l}/`, import.meta.url))
import { existsSync } from "node:fs"
for (const name of ["desktop-closed", "desktop-tilted", "desktop-open", "phone-closed", "phone-open"]) {
  if (!existsSync(dir(a) + name + ".png") || !existsSync(dir(b) + name + ".png")) continue
  const A = await sharp(dir(a) + name + ".png").removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const B = await sharp(dir(b) + name + ".png").removeAlpha().raw().toBuffer()
  const { width, height } = A.info
  const out = Buffer.alloc(width * height)
  let max = 0, over2 = 0, over8 = 0, sum = 0
  for (let i = 0, p = 0; i < A.data.length; i += 3, p++) {
    const d = Math.max(Math.abs(A.data[i] - B[i]), Math.abs(A.data[i + 1] - B[i + 1]), Math.abs(A.data[i + 2] - B[i + 2]))
    sum += d
    if (d > max) max = d
    if (d > 2) over2++
    if (d > 8) over8++
    out[p] = Math.min(255, d * 16)
  }
  await sharp(out, { raw: { width, height, channels: 1 } }).png().toFile(dir(b) + "diff-" + name + ".png")
  const n = width * height
  console.log(name.padEnd(15), `max ${String(max).padStart(3)}  mean ${(sum / n).toFixed(3)}  >2: ${(over2 / n * 100).toFixed(2)}%  >8: ${(over8 / n * 100).toFixed(3)}%`)
}
