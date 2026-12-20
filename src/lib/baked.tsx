import type { Baked } from "@/assets/baked"

/** A baked image (a pre-blurred shadow) placed in the local SVG units it was baked in. Put it before the shape it belongs to. */
export function BakedImage({ b }: { b: Baked }) {
  return <image href={b.href} x={b.x} y={b.y} width={b.w} height={b.h} preserveAspectRatio="none" aria-hidden="true" />
}

/** The smaller copy of an image (from scripts/bake-assets.mjs), found by its file name in the built URL. */
export function smaller(src: string, table: Record<string, string>) {
  for (const k in table) if (src.includes("/" + k + ".") || src.includes("/" + k + "-")) return table[k]
  return undefined
}
