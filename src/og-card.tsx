// Dev-only scene for the link-preview image (public/og-image.png): open /?og on the dev server,
// or run `npm run og` to capture it at 1200×630. It is never part of the production build.
import { FrostedFolderLookbook, type FolderSheet } from "@/components/ui/frosted-folder-lookbook"
import { PREVIEWS } from "@/components/previews"
import { portfolio } from "@/data/portfolio"

// the same prints as the landing page, so the frosted cover shows them through the plastic
const sheets: FolderSheet[] = portfolio.sections.map((s) => {
  const Preview = PREVIEWS[s.id]
  return { preview: <Preview />, alt: s.alt, code: s.code, title: s.title, detail: s.detail }
})

const CSS = `
html,body{margin:0;background:#090a08}
.og{position:relative;width:1200px;height:630px;overflow:hidden;background:#090a08;font-family:var(--sans);color:#dff3f6}
.og-folder{position:absolute;left:-255px;top:0;width:1200px;height:630px;transform-origin:600px 288px;transform:translateY(27px) scale(1.15)}
.og-folder .ffl-hint{display:none}
.og-folder .ffl-shell{cursor:default}
.og-glow{position:absolute;inset:0;pointer-events:none;background:radial-gradient(34% 52% at 74% 50%,rgba(98,200,212,.08),transparent 70%)}
.og-text{position:absolute;left:640px;right:80px;top:50%;transform:translateY(-50%);font-family:"Archivo Cover","Archivo Cover Fallback",var(--sans);font-weight:500}
.og-name{margin:0;font-size:88px;line-height:1;font-weight:500;font-stretch:112.5%;letter-spacing:-.02em;color:#f1fbfc}
.og-rule{width:84px;height:2px;margin:32px 0 28px;background:linear-gradient(90deg,#62c8d4,transparent)}
.og-role{margin:0;font-size:28px;line-height:1.4;color:rgba(223,243,246,.8)}
`

export default function OgCard() {
  const c = portfolio.cover
  return (
    <div className="og">
      <style>{CSS}</style>
      <div className="og-folder">
        <FrostedFolderLookbook
          title={c.title}
          subtitle={c.subtitle}
          footer={c.footer}
          wordmark=""
          tint="#62c8d4"
          paper="#f3f7f9"
          background="#090a08"
          height="630px"
          sheets={sheets}
        />
      </div>
      <div className="og-glow" />
      <div className="og-text">
        <h1 className="og-name">Portfolio</h1>
        <div className="og-rule" />
        <p className="og-role">
          Projects, skills and CV
          <br />
          Kochi
        </p>
      </div>
    </div>
  )
}
