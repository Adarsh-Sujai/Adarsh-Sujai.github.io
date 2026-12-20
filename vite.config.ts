import { fileURLToPath, URL } from "node:url"
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"

export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  // the baked shadows and duotones stay files: inlined they'd all land in the first screen's script as base64
  build: { assetsInlineLimit: (file) => (file.replace(/\\/g, "/").includes("/assets/baked/") ? false : undefined) },
})
