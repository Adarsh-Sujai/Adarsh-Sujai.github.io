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
.og-text{position:absolute;left:640px;right:96px;top:50%;transform:translateY(-50%);text-transform:uppercase}
.og-kicker{display:flex;align-items:center;gap:16px;margin:0 0 30px;font-size:19px;letter-spacing:.42em;color:rgba(223,243,246,.66)}
.og-kicker i{display:block;width:9px;height:9px;border-radius:50%;background:#62c8d4;box-shadow:0 0 14px #62c8d4}
.og-name{margin:0;font-size:60px;line-height:1.08;font-weight:400;letter-spacing:.2em;color:#f1fbfc}
.og-rule{width:84px;height:2px;margin:34px 0 28px;background:linear-gradient(90deg,#62c8d4,transparent)}
.og-role{margin:0;font-size:18px;line-height:1.75;letter-spacing:.28em;color:rgba(223,243,246,.78)}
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
          line={c.line}
          footer={c.footer}
          wordmark=""
          tint="#62c8d4"
          paper="#f6f4ef"
          background="#090a08"
          height="630px"
          sheets={sheets}
        />
      </div>
      <div className="og-glow" />
      <div className="og-text">
        <p className="og-kicker">
          <i />
          Portfolio
        </p>
        <h1 className="og-name">
          Adarsh
        </h1>
        <div className="og-rule" />
        <p className="og-role">
          Software dev &amp;
          <br />
          data scientist · Kochi
        </p>
      </div>
    </div>
  )
}
