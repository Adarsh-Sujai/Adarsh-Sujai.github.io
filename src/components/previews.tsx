import * as React from "react"
import { portfolio } from "@/data/portfolio"
import { PHOTO, SHADOW } from "@/assets/baked"
import { BakedImage, smaller } from "@/lib/baked"

/* Four "studio photos" for the prints, drawn as SVG so they stay sharp at any size.
   Each is a 300×400 flat lay on the same near-black charcoal sweep, lit from the top left,
   with paper and plastic objects on it. They fill the photo area (slice, like object-fit: cover).
   Teal is only an accent here: the seal and ribbon, the stamp, the business card's edge and two skill tags.
   No SVG filters: the drop shadows are pre-blurred images (SHADOW) and the photos are full-colour copies cut to size
   (PHOTO), both made once by scripts/bake-assets.mjs. */

const SANS = "ui-sans-serif,system-ui,-apple-system,'Helvetica Neue',Arial,sans-serif"
const INK = "#212426"
const MUTED = "#66635d"
/** placeholder lines, and the finer lines printed on paper */
const LINE = "#d3cfc6"
const RULE = "#aaa59b"

function useIds() {
  const u = React.useId().replace(/[^a-zA-Z0-9]/g, "")
  return (k: string) => u + k
}

/** Backdrop and paper gradients shared by every preview. */
function Studio({ id, children }: { id: (k: string) => string; children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" style={{ display: "block" }} aria-hidden="true">
      <defs>
        <radialGradient id={id("bg")} cx="38%" cy="30%" r="85%">
          <stop offset="0" stopColor="#5a5957" />
          <stop offset=".45" stopColor="#2e2e2d" />
          <stop offset="1" stopColor="#111111" />
        </radialGradient>
        <radialGradient id={id("vg")} cx="45%" cy="40%" r="75%">
          <stop offset=".55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".55" />
        </radialGradient>
        <linearGradient id={id("pp")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#faf8f4" />
          <stop offset="1" stopColor="#e6e3dc" />
        </linearGradient>
        <linearGradient id={id("pd")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ebe8e1" />
          <stop offset="1" stopColor="#d2cec5" />
        </linearGradient>
        <linearGradient id={id("pl")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".3" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".12" />
          <stop offset="1" stopColor="#fff" stopOpacity=".2" />
        </linearGradient>
        <linearGradient id={id("mt")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#9b9c9c" />
          <stop offset=".3" stopColor="#fafafa" />
          <stop offset=".55" stopColor="#868787" />
          <stop offset=".8" stopColor="#f3f3f2" />
          <stop offset="1" stopColor="#777878" />
        </linearGradient>
        {/* the GitHub and LinkedIn tiles */}
        <linearGradient id={id("tl")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#45484b" />
          <stop offset="1" stopColor="#15171a" />
        </linearGradient>
        <linearGradient id={id("bk")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2c3134" />
          <stop offset=".35" stopColor="#0c0e0f" />
          <stop offset="1" stopColor="#1b1f21" />
        </linearGradient>
      </defs>
      <rect width="300" height="400" fill={"url(#" + id("bg") + ")"} />
      {children}
      <rect width="300" height="400" fill={"url(#" + id("vg") + ")"} pointerEvents="none" />
    </svg>
  )
}

const url = (id: (k: string) => string, k: string) => "url(#" + id(k) + ")"

/** Paper clip, drawn upright with its top at (0,0); about 10 wide and 38 tall. */
function PaperClip({ id, x, y, r = 0, s = 1 }: { id: (k: string) => string; x: number; y: number; r?: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      <BakedImage b={SHADOW.clip} />
      <path d="M3.8 10.6V29.4a1.9 1.9 0 0 0 3.8 0V4.9a3.3 3.3 0 0 0-6.6 0V32.6a4.1 4.1 0 0 0 8.2 0V12.2" fill="none" stroke={url(id, "mt")} strokeWidth="1.1" strokeLinecap="round" />
    </g>
  )
}

/* ---------------------------------------------------------------- 1. About: an ID badge */
export function AboutPreview() {
  const id = useIds()
  const p = portfolio
  return (
    <Studio id={id}>
      {/* clear sleeve behind the badge */}
      <rect x="44" y="70" width="222" height="300" rx="6" transform="rotate(7 155 220)" fill={url(id, "pl")} stroke="#fff" strokeOpacity=".32" />
      {/* lanyard */}
      <path d="M137 -4 L146 70 M163 -4 L154 70" stroke="#5b5c5d" strokeWidth="9" strokeLinecap="butt" />
      <path d="M137 -4 L146 70 M163 -4 L154 70" stroke="#fff" strokeOpacity=".3" strokeWidth="1.2" />
      <g transform="rotate(-4 150 210)">
        <BakedImage b={SHADOW.badge} />
        <rect x="54" y="66" width="192" height="270" rx="9" fill={url(id, "pp")} />
        <path d="M54 75a9 9 0 0 1 9-9h174a9 9 0 0 1 9 9v27H54z" fill={INK} />
        <rect x="134" y="73" width="32" height="6" rx="3" fill="#0b0c0c" opacity=".85" />
        <rect x="145" y="52" width="10" height="26" rx="2" fill={url(id, "mt")} />
        <text x="68" y="96" fontFamily={SANS} fontSize="7.2" letterSpacing="2.4" fill="#f4f2ec">PERSONNEL FILE</text>
        <text x="232" y="96" fontFamily={SANS} fontSize="7.2" letterSpacing="2" fill="#c9c5bb" textAnchor="end">NO. 01</text>
        <clipPath id={id("ph")}>
          <rect x="70" y="112" width="160" height="160" rx="3" />
        </clipPath>
        <rect x="70" y="112" width="160" height="160" rx="3" fill="#1c1d1e" />
        <image href={PHOTO.portrait} x="62" y="104" width="176" height="176" preserveAspectRatio="none" clipPath={url(id, "ph")} />
        <rect x="70" y="112" width="160" height="160" rx="3" fill="none" stroke="#1c1d1e" strokeOpacity=".25" />
        <text x="70" y="295" fontFamily={SANS} fontSize="13.5" fontWeight="600" letterSpacing="1.6" fill={INK}>{p.name.toUpperCase()}</text>
        <text x="70" y="310" fontFamily={SANS} fontSize="6.6" letterSpacing="2" fill={MUTED}>DEV · DATA SCIENCE · KOCHI</text>
        {/* barcode */}
        <g fill={INK}>
          {[0, 3, 5, 9, 11, 12, 16, 19, 21, 24, 27, 28, 31, 35, 37, 40, 42, 45].map((b, i) => (
            <rect key={i} x={182 + b} y="316" width={i % 3 === 0 ? 1.8 : 1} height="11" />
          ))}
        </g>
        <rect x="70" y="318" width="56" height="3" rx="1.5" fill={LINE} />
        <rect x="70" y="324" width="38" height="3" rx="1.5" fill={LINE} />
      </g>
      <PaperClip id={id} x={226} y={70} r={14} s={1.25} />
    </Studio>
  )
}

/* ---------------------------------------------------------------- 2. Education & skills: a sealed degree certificate */
function Chip({ x, y, r, label, tone, id }: { x: number; y: number; r: number; label: string; tone: "paper" | "teal" | "ink"; id: (k: string) => string }) {
  const w = 16 + label.length * 6.6
  const fill = tone === "paper" ? url(id, "pp") : tone === "teal" ? "#1f7480" : "#46484a"
  const fg = tone === "paper" ? INK : "#eefafb"
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <BakedImage b={label.length <= 2 ? SHADOW.chip2 : label.length === 3 ? SHADOW.chip3 : SHADOW.chip6} />
      <rect x={-w / 2} y="-11" width={w} height="22" rx="11" fill={fill} />
      {tone === "teal" ? <rect x={-w / 2 + 1} y="-10" width={w - 2} height="9" rx="8" fill="#fff" opacity=".18" /> : null}
      <text x="0" y="3.6" textAnchor="middle" fontFamily={SANS} fontSize="10" fontWeight="600" letterSpacing=".6" fill={fg}>{label}</text>
    </g>
  )
}

export function EducationPreview() {
  const id = useIds()
  const seal = Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2
    const rr = i % 2 ? 21 : 24
    return (Math.cos(a) * rr).toFixed(2) + "," + (Math.sin(a) * rr).toFixed(2)
  }).join(" ")
  return (
    <Studio id={id}>
      {/* certificate cards stacked behind */}
      <g transform="rotate(11 170 90)">
        <BakedImage b={SHADOW.certA} />
        <rect x="88" y="30" width="176" height="120" rx="2" fill={url(id, "pd")} />
      </g>
      <g transform="rotate(-9 120 100)">
        <BakedImage b={SHADOW.certB} />
        <rect x="34" y="44" width="176" height="120" rx="2" fill={url(id, "pp")} />
        <rect x="46" y="56" width="152" height="96" fill="none" stroke={RULE} strokeWidth=".8" />
        <rect x="70" y="72" width="104" height="5" rx="2.5" fill={LINE} />
      </g>
      {/* the degree certificate */}
      <g transform="rotate(-3 150 200)">
        <BakedImage b={SHADOW.degree} />
        <rect x="30" y="104" width="240" height="176" rx="2" fill={url(id, "pp")} />
        <rect x="40" y="114" width="220" height="156" fill="none" stroke="#8f8a80" strokeWidth="1.2" />
        <rect x="44" y="118" width="212" height="148" fill="none" stroke="#8f8a80" strokeWidth=".5" />
        <text x="150" y="144" textAnchor="middle" fontFamily="Georgia,'Times New Roman',serif" fontSize="15" letterSpacing="4.4" fill={INK}>DEGREE</text>
        <text x="150" y="156" textAnchor="middle" fontFamily={SANS} fontSize="5.4" letterSpacing="2.6" fill={MUTED}>BACHELOR OF COMPUTER APPLICATIONS</text>
        <text x="150" y="184" textAnchor="middle" fontFamily="Georgia,'Times New Roman',serif" fontStyle="italic" fontSize="16" fill="#36393b">Data Science</text>
        <line x1="86" y1="190" x2="214" y2="190" stroke={RULE} strokeWidth=".6" />
        <rect x="74" y="202" width="152" height="3.2" rx="1.6" fill={LINE} />
        <rect x="88" y="210" width="124" height="3.2" rx="1.6" fill={LINE} />
        <rect x="62" y="246" width="56" height=".8" fill="#8f8a80" />
        <text x="90" y="256" textAnchor="middle" fontFamily={SANS} fontSize="4.6" letterSpacing="1.6" fill={MUTED}>2021 — 24</text>
        {/* ribbon + wax seal */}
        <path d="M206 246 L196 296 L205 289 L211 299 L216 250 Z" fill="#1d6f7a" />
        <path d="M222 246 L236 294 L226 289 L222 299 L212 250 Z" fill="#14535c" />
        <g transform="translate(214 238)">
          <BakedImage b={SHADOW.seal} />
          <polygon points={seal} fill="#0f4952" />
          <circle r="17" fill="none" stroke="#62c8d4" strokeOpacity=".55" strokeWidth="1.2" />
          <circle r="13" fill="#145b65" />
          <path d="M0 -8 L2.35 -3.2 L7.6 -2.5 L3.8 1.2 L4.7 6.5 L0 4 L-4.7 6.5 L-3.8 1.2 L-7.6 -2.5 L-2.35 -3.2 Z" fill="#8fdbe4" opacity=".75" />
          <ellipse cx="-7" cy="-11" rx="7" ry="3.4" fill="#fff" opacity=".16" transform="rotate(-30 -7 -11)" />
        </g>
      </g>
      {/* skill chips scattered on top */}
      <Chip id={id} x={70} y={312} r={-8} label="Python" tone="teal" />
      <Chip id={id} x={150} y={330} r={5} label="SQL" tone="paper" />
      <Chip id={id} x={232} y={318} r={-4} label="ML" tone="ink" />
      <Chip id={id} x={96} y={358} r={6} label="Pandas" tone="paper" />
      <Chip id={id} x={196} y={364} r={-7} label="Git" tone="teal" />
      <Chip id={id} x={262} y={352} r={10} label="CV" tone="paper" />
    </Studio>
  )
}

/* ---------------------------------------------------------------- 3. Projects: a fan of screenshot prints */
/* The screenshots are in full colour, only slightly muted (baked in) so four of them side by side don't shout.
   The Projects page itself shows the originals. */
export function ProjectsPreview() {
  const id = useIds()
  const shots = portfolio.projects.slice(0, 4).map((pr) => pr.images[0])
  const angles = [-20, -7, 6, 19]
  const lift = [8, 0, 2, 10]
  return (
    <Studio id={id}>
      <defs>
        <linearGradient id={id("gl")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".32" />
          <stop offset=".38" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".22" />
        </linearGradient>
      </defs>
      {/* clear sleeve the prints were pulled from */}
      <rect x="30" y="196" width="240" height="190" rx="5" transform="rotate(-4 150 290)" fill={url(id, "pl")} stroke="#fff" strokeOpacity=".32" />
      <g transform="translate(150 356)">
        {shots.map((src, i) => (
          <g key={i} transform={`rotate(${angles[i]}) translate(0 ${lift[i]})`}>
            <BakedImage b={SHADOW.fan} />
            <rect x="-50" y="-266" width="100" height="232" rx="2" fill={url(id, "pp")} />
            <clipPath id={id("c" + i)}>
              <rect x="-43" y="-259" width="86" height="194" />
            </clipPath>
            <rect x="-43" y="-259" width="86" height="194" fill="#1c1d1e" />
            <image href={smaller(src, PHOTO) || src} x="-43" y="-259" width="86" height="194" preserveAspectRatio="none" clipPath={url(id, "c" + i)} />
            <rect x="-43" y="-259" width="86" height="194" fill={url(id, "gl")} />
            <rect x="-43" y="-259" width="86" height="194" fill="none" stroke="#1c1d1e" strokeOpacity=".22" />
            <rect x="-38" y="-54" width={28 + i * 7} height="3" rx="1.5" fill={LINE} />
            <rect x="-38" y="-47" width={18 + i * 4} height="2.4" rx="1.2" fill="#dfdbd3" />
            <text x="41" y="-48" textAnchor="end" fontFamily={SANS} fontSize="5.2" letterSpacing="1.4" fill={MUTED}>{"0" + (i + 1)}</text>
          </g>
        ))}
        {/* binder clip holding the fan */}
        <g transform="translate(0 -24)">
          <BakedImage b={SHADOW.fanClip} />
          <path d="M-11 6 C-16 20 -22 30 -30 38 M11 6 C16 20 22 30 30 38" fill="none" stroke={url(id, "mt")} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M-24 -14h48a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4h-48a4 4 0 0 1-4-4v-18a4 4 0 0 1 4-4z" fill={url(id, "bk")} />
          <rect x="-12" y="-14" width="7" height="26" fill="#fff" opacity=".22" />
        </g>
      </g>
      <text x="22" y="34" fontFamily={SANS} fontSize="7" letterSpacing="2.6" fill="#f4f2ec" opacity=".92">WORK SAMPLES · 05</text>
    </Studio>
  )
}

/* ---------------------------------------------------------------- 4. Contact: card, envelope, tiles, CV */
function Tile({ id, x, y, r, children }: { id: (k: string) => string; x: number; y: number; r: number; children: React.ReactNode }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <BakedImage b={SHADOW.tile} />
      <rect x="-27" y="-27" width="54" height="54" rx="11" fill={url(id, "tl")} />
      <rect x="-26" y="-26" width="52" height="52" rx="10" fill="none" stroke="#fff" strokeOpacity=".28" />
      <path d="M-22 -16a8 8 0 0 1 8-8h28" stroke="#fff" strokeOpacity=".3" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      {children}
    </g>
  )
}

const GITHUB =
  "M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"

export function ContactPreview() {
  const id = useIds()
  return (
    <Studio id={id}>
      {/* envelope */}
      <g transform="rotate(6 150 250)">
        <BakedImage b={SHADOW.envelope} />
        <rect x="26" y="176" width="248" height="152" rx="3" fill={url(id, "pd")} />
        <path d="M26 179 L150 262 L274 179" fill="none" stroke={RULE} strokeWidth="1.1" />
        <path d="M26 328 L122 244 M274 328 L178 244" fill="none" stroke="#bbb6ac" strokeWidth=".8" />
        <rect x="234" y="188" width="28" height="32" fill="#2f8f9b" />
        <rect x="237" y="191" width="22" height="26" fill="none" stroke="#bff0f5" strokeOpacity=".6" strokeDasharray="1.5 1.5" />
      </g>
      {/* folded CV */}
      <g transform="rotate(-9 96 120)">
        <BakedImage b={SHADOW.cv} />
        <path d="M34 34h124v88H34z" fill="#f8f6f1" />
        <path d="M34 122h124l-4 84H38z" fill="#e9e6df" />
        <path d="M34 122h124" stroke="#b5b0a6" strokeWidth=".8" />
        <path d="M34 122h124l-4 10H38z" fill="#000" opacity=".08" />
        <text x="50" y="92" fontFamily={SANS} fontSize="44" fontWeight="700" letterSpacing="2" fill={INK}>CV</text>
        <rect x="50" y="102" width="70" height="3" rx="1.5" fill={LINE} />
        {[140, 150, 160, 170, 180].map((yy, i) => (
          <rect key={yy} x="50" y={yy} width={i % 2 ? 76 : 92} height="3" rx="1.5" fill={LINE} />
        ))}
      </g>
      {/* GitHub and LinkedIn tiles */}
      <Tile id={id} x={214} y={70} r={9}>
        <path d={GITHUB} transform="translate(-14 -14) scale(1.75)" fill="#f6f4ef" />
      </Tile>
      <Tile id={id} x={232} y={140} r={-7}>
        <rect x="-15" y="-15" width="30" height="30" rx="5" fill="#f6f4ef" />
        <text x="0" y="8" textAnchor="middle" fontFamily={SANS} fontSize="21" fontWeight="700" fill="#212426">in</text>
      </Tile>
      {/* business card */}
      <g transform="rotate(-5 170 290)">
        <BakedImage b={SHADOW.card} />
        <rect x="96" y="246" width="164" height="94" rx="3" fill={url(id, "pp")} />
        <rect x="96" y="246" width="6" height="94" fill="#2f8f9b" />
        <text x="114" y="276" fontFamily={SANS} fontSize="10.5" fontWeight="600" letterSpacing="1.6" fill={INK}>{portfolio.name.toUpperCase()}</text>
        <text x="114" y="288" fontFamily={SANS} fontSize="5.4" letterSpacing="1.8" fill={MUTED}>DEVELOPER &amp; DATA SCIENTIST</text>
        <circle cx="117" cy="312" r="3.2" fill="none" stroke={MUTED} strokeWidth="1" />
        <rect x="125" y="310.4" width="82" height="3" rx="1.5" fill={LINE} />
        <circle cx="117" cy="324" r="3.2" fill="none" stroke={MUTED} strokeWidth="1" />
        <rect x="125" y="322.4" width="64" height="3" rx="1.5" fill={LINE} />
      </g>
      <PaperClip id={id} x={140} y={28} r={-6} s={1.2} />
    </Studio>
  )
}

export const PREVIEWS = { about: AboutPreview, education: EducationPreview, projects: ProjectsPreview, contact: ContactPreview }
