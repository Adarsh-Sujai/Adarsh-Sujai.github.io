// Bakes the images that replace live filters, once (run again only if a shape, shadow or source image changes):
//   node scripts/bake-assets.mjs
// Writes src/assets/baked/*.webp|png and src/assets/baked/index.ts (generated; imports them for Vite).
//  - grain.png: one 128x128 tiling grain tile (white, alpha noise), used as a plain background-image.
//  - shadow-*.webp: pre-blurred drop shadows. Each is drawn by Edge from the exact SVG filter it replaces, with only
//    the shadow kept (blur of the alpha, offset, flood), cropped to the same filter region, so it matches pixel for
//    pixel. They are placed back as <image> in the same local coordinates the filter used.
//  - duo-*.webp: the teal duotone of the About portrait and the project screenshots in the print previews, drawn by
//    Edge through the original feColorMatrix/feComponentTransfer filter, at 3 px per SVG unit.
//  - the resized copies used in srcset: project screenshots at 300 px wide, the portrait at 700, the CV page at 540.
import { chromium } from "playwright-core"
import sharp from "sharp"
import { mkdir, writeFile, readdir } from "node:fs/promises"
import { fileURLToPath } from "node:url"

const SRC = fileURLToPath(new URL("../src/", import.meta.url))
const PUB = fileURLToPath(new URL("../public/", import.meta.url))
const OUT = SRC + "assets/baked/"
await mkdir(OUT, { recursive: true })

// ---------------------------------------------------------------------------------------------- shapes
const R = (x, y, w, h, rx) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/>`
const PREVIEW_CLIP = `<path d="M3.8 10.6V29.4a1.9 1.9 0 0 0 3.8 0V4.9a3.3 3.3 0 0 0-6.6 0V32.6a4.1 4.1 0 0 0 8.2 0V12.2" fill="none" stroke="#000" stroke-width="1.1" stroke-linecap="round"/>`
const seal = Array.from({ length: 36 }, (_, i) => {
  const a = (i / 36) * Math.PI * 2
  const rr = i % 2 ? 21 : 24
  return (Math.cos(a) * rr).toFixed(2) + "," + (Math.sin(a) * rr).toFixed(2)
}).join(" ")
const SEAL = `<polygon points="${seal}"/><circle r="17" fill="none" stroke="#000" stroke-width="1.2"/><circle r="13"/><ellipse cx="-7" cy="-11" rx="7" ry="3.4" transform="rotate(-30 -7 -11)"/>`
const FAN_CLIP = `<path d="M-11 6 C-16 20 -22 30 -30 38 M11 6 C16 20 22 30 30 38" fill="none" stroke="#000" stroke-width="2.2" stroke-linecap="round"/><path d="M-24 -14h48a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4h-48a4 4 0 0 1-4-4v-18a4 4 0 0 1 4-4z"/>`
const chip = (label) => {
  const w = 16 + label.length * 6.6
  return R(-w / 2, -11, w, 22, 11)
}
// the folder's own clips (CSS drop-shadow in CSS px; drawn here in each SVG's viewBox units)
const FOLDER_PCLIP = `<path d="M9 26V72a4.5 4.5 0 0 0 9 0V12a8 8 0 0 0-16 0V80a10 10 0 0 0 20 0V30" fill="none" stroke="#000" stroke-width="2.1" stroke-linecap="round"/>`
const FOLDER_BCLIP = `<path d="M80 15C60 19 46 27 31 23.5a9 9 0 1 0 0 17C46 37 60 45 80 49" fill="none" stroke="#000" stroke-width="2.6" stroke-linecap="round"/><path d="M76 5h30a5 5 0 0 1 5 5v44a5 5 0 0 1-5 5H76z"/><path d="M76 5v54" stroke="#000" stroke-width="1.4"/>`

const SH = { dx: 3, dy: 7, sd: 6, color: "#020c0f", opacity: 0.55, region: "box" } // previews' feDropShadow "sh"
const SS = { dx: 1.5, dy: 3, sd: 2.4, color: "#020c0f", opacity: 0.5, region: "box" } // and "ss"
// CSS drop-shadow(x y blur colour): Chrome draws it with the blur as the standard deviation (measured; not half of
// it, as for box-shadow); px -> units at the folder's size.
// The folder clips change size with the window, so each is baked at a wide (1440x900) and a phone (390x844) scale.
const css = (x, y, blur, opacity, pxPerUnit) => ({ dx: x / pxPerUnit, dy: y / pxPerUnit, sd: blur / pxPerUnit, color: "#000", opacity, region: "free" })

const SHADOWS = {
  badge: { shape: R(54, 66, 192, 270, 9), ...SH, ppu: 1.5 },
  certA: { shape: R(88, 30, 176, 120, 2), ...SH, ppu: 1.5 },
  certB: { shape: R(34, 44, 176, 120, 2), ...SH, ppu: 1.5 },
  degree: { shape: R(30, 104, 240, 176, 2), ...SH, ppu: 1.5 },
  fan: { shape: R(-50, -266, 100, 232, 2), ...SH, ppu: 1.5 },
  tile: { shape: R(-27, -27, 54, 54, 11), ...SH, ppu: 1.5 },
  envelope: { shape: R(26, 176, 248, 152, 3), ...SH, ppu: 1.5 },
  cv: { shape: `<path d="M34 34h124v88H34z"/><path d="M34 122h124l-4 84H38z"/>`, ...SH, ppu: 1.5 },
  card: { shape: R(96, 246, 164, 94, 3), ...SH, ppu: 1.5 },
  clip: { shape: PREVIEW_CLIP, ...SS, ppu: 4 },
  seal: { shape: SEAL, ...SS, ppu: 3 },
  fanClip: { shape: FAN_CLIP, ...SS, ppu: 3 },
  chip2: { shape: chip("ML"), ...SS, ppu: 3 },
  chip3: { shape: chip("SQL"), ...SS, ppu: 3 },
  chip6: { shape: chip("Python"), ...SS, ppu: 3 },
  pclipWide: { shape: FOLDER_PCLIP, ...css(0, 2, 2, 0.45, 101 / 94), ppu: 4 },
  pclipCompact: { shape: FOLDER_PCLIP, ...css(0, 2, 2, 0.45, 73.8 / 94), ppu: 4 },
  bclipWide: { shape: FOLDER_BCLIP, ...css(0, 6, 8, 0.5, 120.4 / 120), ppu: 3 },
  bclipCompact: { shape: FOLDER_BCLIP, ...css(0, 6, 8, 0.5, 78.2 / 120), ppu: 3 },
}

// ---------------------------------------------------------------------------------------------- render in Edge
const browser = await chromium.launch({ channel: "msedge", headless: true })
const page = await (await browser.newContext({ deviceScaleFactor: 1 })).newPage()
await page.setContent("<html><body style='margin:0;background:transparent'></body></html>")
const meta = {}

for (const [key, s] of Object.entries(SHADOWS)) {
  // the shape's own box, as the filter region is a share of it
  const bbox = await page.evaluate((shape) => {
    document.body.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><g id="g">${shape}</g></svg>`
    const b = document.getElementById("g").getBBox()
    return { x: b.x, y: b.y, w: b.width, h: b.height }
  }, s.shape)
  const m = 3 * s.sd + Math.max(Math.abs(s.dx), Math.abs(s.dy)) + 2
  const reg =
    s.region === "box"
      ? { x: bbox.x - 0.3 * bbox.w, y: bbox.y - 0.3 * bbox.h, w: 1.6 * bbox.w, h: 1.6 * bbox.h }
      : { x: bbox.x - m, y: bbox.y - m, w: bbox.w + 2 * m, h: bbox.h + 2 * m }
  // whole pixels at this scale, so the image lands exactly on the region
  const W = Math.ceil(reg.w * s.ppu)
  const H = Math.ceil(reg.h * s.ppu)
  reg.w = W / s.ppu
  reg.h = H / s.ppu
  const filterAttrs = s.region === "box" ? `x="-30%" y="-30%" width="160%" height="160%"` : `filterUnits="userSpaceOnUse" x="${reg.x}" y="${reg.y}" width="${reg.w}" height="${reg.h}"`
  await page.evaluate(
    ({ shape, s, reg, W, H, filterAttrs }) => {
      document.body.innerHTML =
        `<svg id="s" xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${reg.x} ${reg.y} ${reg.w} ${reg.h}" style="display:block">` +
        `<defs><filter id="f" ${filterAttrs}>` +
        `<feGaussianBlur in="SourceAlpha" stdDeviation="${s.sd}"/><feOffset dx="${s.dx}" dy="${s.dy}" result="o"/>` +
        `<feFlood flood-color="${s.color}" flood-opacity="${s.opacity}"/><feComposite in2="o" operator="in"/></filter></defs>` +
        `<g filter="url(#f)">${shape}</g></svg>`
    },
    { shape: s.shape, s, reg, W, H, filterAttrs },
  )
  const png = await page.locator("#s").screenshot({ omitBackground: true })
  await sharp(png).webp({ quality: 90, alphaQuality: 100 }).toFile(OUT + `shadow-${key}.webp`)
  meta["shadow-" + key] = { x: +reg.x.toFixed(3), y: +reg.y.toFixed(3), w: +reg.w.toFixed(3), h: +reg.h.toFixed(3) }
  console.log("shadow", key, W + "x" + H)
}

// duotone: the same filter the previews used, on the part of the image each preview shows
const DUO_FILTER =
  `<filter id="d" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer>` +
  `<feFuncR type="table" tableValues="0.02 0.30 0.86"/><feFuncG type="table" tableValues="0.08 0.42 0.95"/><feFuncB type="table" tableValues="0.10 0.46 0.96"/>` +
  `</feComponentTransfer></filter>`
const duo = async (name, file, w, h, par) => {
  const ppu = 3
  const data = "data:image/" + (file.endsWith(".jpg") ? "jpeg" : "webp") + ";base64," + (await sharp(file).toBuffer()).toString("base64")
  await page.evaluate(
    ({ data, w, h, par, ppu, f }) =>
      new Promise((done) => {
        document.body.innerHTML = `<svg id="s" xmlns="http://www.w3.org/2000/svg" width="${w * ppu}" height="${h * ppu}" viewBox="0 0 ${w} ${h}" style="display:block"><defs>${f}</defs><image href="${data}" width="${w}" height="${h}" preserveAspectRatio="${par}" filter="url(#d)"/></svg>`
        const img = new Image()
        img.onload = () => requestAnimationFrame(() => requestAnimationFrame(done))
        img.src = data
      }),
    { data, w, h, par, ppu, f: DUO_FILTER },
  )
  const png = await page.locator("#s").screenshot()
  await sharp(png).webp({ quality: 84 }).toFile(OUT + `duo-${name}.webp`)
  console.log("duo", name)
}
await duo("portrait", SRC + "assets/portrait.jpg", 176, 176, "xMidYMid slice")
const shots = (await readdir(SRC + "assets/projects")).filter((f) => f.endsWith("-1.webp"))
for (const f of shots) await duo(f.replace(".webp", ""), SRC + "assets/projects/" + f, 86, 194, "xMidYMin slice")
await browser.close()

// ---------------------------------------------------------------------------------------------- grain
// value noise, lightly smoothed so it reads like the old fractal noise at .9 frequency; tiles seamlessly (wraps)
{
  const N = 128
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const v = Float32Array.from({ length: N * N }, rnd)
  const sm = new Float32Array(N * N)
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let a = 0
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) a += v[((y + j + N) % N) * N + ((x + i + N) % N)] * (i || j ? (i && j ? 0.05 : 0.1) : 0.4)
      sm[y * N + x] = a
    }
  let lo = 1, hi = 0
  for (const a of sm) (lo = Math.min(lo, a)), (hi = Math.max(hi, a))
  const px = Buffer.alloc(N * N * 4)
  for (let p = 0; p < N * N; p++) {
    px[p * 4] = px[p * 4 + 1] = px[p * 4 + 2] = 255
    px[p * 4 + 3] = Math.round(((sm[p] - lo) / (hi - lo)) * 31) * 8 // 32 levels: plenty at this strength, and a smaller file
  }
  await sharp(px, { raw: { width: N, height: N, channels: 4 } }).png({ compressionLevel: 9 }).toFile(OUT + "grain.png")
  console.log("grain 128x128")
}

// ---------------------------------------------------------------------------------------------- resized copies
const SIZED = OUT + "sized/"
await mkdir(SIZED, { recursive: true })
for (const f of (await readdir(SRC + "assets/projects")).filter((f) => f.endsWith(".webp")))
  await sharp(SRC + "assets/projects/" + f).resize(300).webp({ quality: 82 }).toFile(SIZED + f.replace(".webp", "-300.webp"))
await sharp(SRC + "assets/portrait.jpg").resize(700).jpeg({ quality: 82, mozjpeg: true }).toFile(SIZED + "portrait-700.jpg")
await sharp(PUB + "cv-preview.webp").resize(540).webp({ quality: 82 }).toFile(PUB + "cv-preview-540.webp")
console.log("sized copies")

// ---------------------------------------------------------------------------------------------- index.ts
const id = (s) => s.replace(/[^a-zA-Z0-9]+(.)/g, (_, c) => c.toUpperCase())
const files = (await readdir(OUT)).filter((f) => /\.(webp|png)$/.test(f))
let ts = "// Generated by scripts/bake-assets.mjs. Don't edit by hand.\n"
for (const f of files) ts += `import ${id("u-" + f.replace(/\.\w+$/, ""))} from "./${f}"\n`
const sized = (await readdir(SIZED)).filter((f) => /\.(webp|jpg)$/.test(f))
for (const f of sized) ts += `import ${id("s-" + f.replace(/\.\w+$/, ""))} from "./sized/${f}"\n`
ts += "\nexport type Baked = { href: string; x: number; y: number; w: number; h: number }\n"
ts += "/** pre-blurred shadows, in the local SVG units of the shape they belong to */\nexport const SHADOW = {\n"
for (const k of Object.keys(SHADOWS)) {
  const m = meta["shadow-" + k]
  ts += `  ${k}: { href: ${id("u-shadow-" + k)}, x: ${m.x}, y: ${m.y}, w: ${m.w}, h: ${m.h} },\n`
}
ts += "} satisfies Record<string, Baked>\n\n/** duotone copies for the print previews, keyed by the source file's name */\nexport const DUO: Record<string, string> = {\n"
for (const f of files.filter((f) => f.startsWith("duo-"))) ts += `  "${f.slice(4, -5)}": ${id("u-" + f.slice(0, -5))},\n`
ts += "}\n\nexport const GRAIN = " + id("u-grain") + "\n\n/** smaller copies for srcset, keyed by the source file's name */\nexport const SMALL: Record<string, string> = {\n"
for (const f of sized) ts += `  "${f.replace(/-\d+\.\w+$/, "")}": ${id("s-" + f.replace(/\.\w+$/, ""))},\n`
ts += "}\n"
await writeFile(OUT + "index.ts", ts)
console.log("index.ts")
