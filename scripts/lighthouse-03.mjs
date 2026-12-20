// Lighthouse (mobile, performance only) 3 times against a served build, in Edge, and the median of each figure.
//   node scripts/lighthouse-03.mjs <label> [url]   -> reports/03-measure/<label>/lighthouse-<n>.json and lighthouse.json
// Uses `npx lighthouse` (fetched into the npx cache on first use; nothing is added to the project).
import { execFileSync } from "node:child_process"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"

const label = process.argv[2] || "run"
const url = process.argv[3] || "http://localhost:4179/"
const runs = Number(process.env.RUNS || 3)
const out = fileURLToPath(new URL(`../reports/03-measure/${label}/`, import.meta.url))
await mkdir(out, { recursive: true })
const CHROME_PATH = process.env.CHROME_PATH || "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"

const rows = []
for (let i = 1; i <= runs; i++) {
  const file = `${out}lighthouse-${i}.json`
  execFileSync(
    "npx",
    ["--yes", "lighthouse", url, "--only-categories=performance", "--output=json", `--output-path="${file}"`, '--chrome-flags="--headless=new"', "--quiet"],
    { env: { ...process.env, CHROME_PATH }, stdio: "inherit", shell: true },
  )
  const r = JSON.parse(await readFile(file, "utf8"))
  const a = r.audits
  const row = {
    score: Math.round(r.categories.performance.score * 100),
    lcp: Math.round(a["largest-contentful-paint"].numericValue),
    fcp: Math.round(a["first-contentful-paint"].numericValue),
    cls: +a["cumulative-layout-shift"].numericValue.toFixed(3),
    tbt: Math.round(a["total-blocking-time"].numericValue),
    inp: a["interaction-to-next-paint"] ? Math.round(a["interaction-to-next-paint"].numericValue) : null,
    si: Math.round(a["speed-index"].numericValue),
    lcpElement: a["largest-contentful-paint-element"]?.details?.items?.[0]?.items?.[0]?.node?.snippet || null,
    bytes: Math.round(a["total-byte-weight"].numericValue / 1024),
  }
  rows.push(row)
  console.log(label, i, JSON.stringify(row))
}
const med = (k) => {
  const v = rows.map((r) => r[k]).filter((x) => x !== null).sort((p, q) => p - q)
  return v.length ? v[Math.floor(v.length / 2)] : null
}
const median = { score: med("score"), lcp: med("lcp"), fcp: med("fcp"), cls: med("cls"), tbt: med("tbt"), inp: med("inp"), si: med("si"), kb: med("bytes"), lcpElement: rows[0].lcpElement }
await writeFile(out + "lighthouse.json", JSON.stringify({ url, runs: rows, median }, null, 2))
console.log(label, "median", JSON.stringify(median))
