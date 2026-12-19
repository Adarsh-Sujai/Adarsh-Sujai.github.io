// Renders public/favicon.svg into the PNG and ICO icons. Run: npm run icons
import { readFile, writeFile } from "node:fs/promises"
import sharp from "sharp"
import pngToIco from "png-to-ico"

const pub = new URL("../public/", import.meta.url)
const svg = await readFile(new URL("favicon.svg", pub))
const png = (size, bg) => {
  let img = sharp(svg, { density: Math.ceil((72 * size) / 64) * 2 }).resize(size, size)
  if (bg) img = img.flatten({ background: bg })
  return img.png().toBuffer()
}

// the touch icon gets no transparency: iOS fills transparent corners with black or white
const touch = await sharp(svg, { density: 576 })
  .resize(152, 152)
  .extend({ top: 14, bottom: 14, left: 14, right: 14, background: "#090a08" })
  .flatten({ background: "#090a08" })
  .png()
  .toBuffer()
await writeFile(new URL("apple-touch-icon.png", pub), touch)
await writeFile(new URL("icon-192.png", pub), await png(192))
await writeFile(new URL("icon-512.png", pub), await png(512))
await writeFile(new URL("favicon.ico", pub), await pngToIco([await png(16), await png(32), await png(48)]))
console.log("icons written")
