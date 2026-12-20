import * as React from "react"
import { portfolio, type Project, type Stat } from "@/data/portfolio"
import { Marked, ext } from "@/lib/markup"
import { SMALL } from "@/assets/baked"
import { smaller } from "@/lib/baked"
import { FactGlyph, GitHubMark, LinkedInMark, MailMark, PaperClipSvg, BinderClipSvg } from "@/components/icons"

export type Zoom = (images: string[], index: number, title: string) => void
type PageProps = { onZoom: Zoom; scroller: React.RefObject<HTMLDivElement | null> }

const p = portfolio

/** srcset with the baked smaller copy (scripts/bake-assets.mjs) next to the original */
const srcSet = (src: string, full: number, small: number) => {
  const s = smaller(src, SMALL)
  return s ? `${s} ${small}w, ${src} ${full}w` : undefined
}

function Stamp({ children, as: Tag = "h3" }: { children: React.ReactNode; as?: "h2" | "h3" }) {
  return <Tag className="fp-stamp">{children}</Tag>
}

function Seal({ size = 46, className }: { size?: number; className?: string }) {
  const pts = Array.from({ length: 32 }, (_, i) => {
    const a = (i / 32) * Math.PI * 2
    const r = i % 2 ? 21 : 24
    return (Math.cos(a) * r).toFixed(2) + "," + (Math.sin(a) * r).toFixed(2)
  }).join(" ")
  return (
    <svg className={className} viewBox="-26 -26 52 52" width={size} height={size} aria-hidden="true">
      <polygon points={pts} fill="#1a6872" />
      <circle r="17.5" fill="none" stroke="#bff0f5" strokeOpacity=".6" strokeWidth="1" />
      <circle r="14" fill="#1d7480" />
      <path d="M0 -8 L2.35 -3.2 L7.6 -2.5 L3.8 1.2 L4.7 6.5 L0 4 L-4.7 6.5 L-3.8 1.2 L-7.6 -2.5 L-2.35 -3.2 Z" fill="#dff7fa" opacity=".85" />
    </svg>
  )
}

/* ---------------------------------------------------------------- About */
export function AboutPage(_: PageProps) {
  return (
    <div className="fp-spread fp-fit">
      <section className="fp-leaf" aria-label="Profile">
        <p className="fp-kicker">Personnel file · No. 01</p>
        <div className="fp-id">
          <figure className="fp-polaroid fp-portrait">
            <PaperClipSvg className="fp-polaroid-clip" height={62} />
            <img
              className="fp-raw"
              src={p.portrait}
              srcSet={srcSet(p.portrait, 1000, 700)}
              sizes="(max-width: 720px) 132px, 230px"
              alt={"Portrait of " + p.name}
              width={1000}
              height={1094}
              loading="lazy"
              decoding="async"
            />
            <figcaption>{p.firstName} · {p.location.split(",")[0]}</figcaption>
          </figure>
          <div className="fp-id-text">
            <h3 className="fp-name">{p.name}</h3>
            <p className="fp-role">{p.role}</p>
            <p className="fp-meta">
              <span>Based in</span> {p.location}
            </p>
          </div>
        </div>
        <p className="fp-greet">{p.greeting}</p>
        <p className="fp-lede">
          <Marked text={p.bio} />
        </p>
      </section>
      <section className="fp-leaf" aria-label="About">
        <div className="fp-block">
          <Stamp>Fun facts</Stamp>
          <p className="fp-note">{p.factsNote}</p>
          <ul className="fp-facts">
            {p.facts.map((f) => (
              <li key={f.text}>
                <span className="fp-fact-ico">
                  <FactGlyph icon={f.icon} />
                </span>
                {f.text}
              </li>
            ))}
          </ul>
        </div>

        <div className="fp-block">
          <Stamp>Languages</Stamp>
          <ul className="fp-langs">
            {p.languages.map((l) => (
              <li key={l.name}>
                <span className="fp-lang-name">{l.name}</span>
                <span className="fp-lang-bar" aria-hidden="true">
                  <span style={{ width: l.value * 100 + "%" }} />
                </span>
                <span className="fp-lang-level">{l.level}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  )
}

/* ---------------------------------------------------------------- Education & skills */
export function EducationPage(_: PageProps) {
  return (
    <div className="fp-spread fp-fit">
      <section className="fp-leaf" aria-label="Education">
        <Stamp>Education</Stamp>
        <p className="fp-note">{p.educationIntro}</p>
        <article className="fp-doc fp-degree">
          <BinderClipSvg className="fp-doc-clip" width={46} />
          <p className="fp-doc-kind">Degree</p>
          <h4 className="fp-doc-title">{p.degree.title}</h4>
          <p className="fp-doc-place">{p.degree.place}</p>
          <p className="fp-doc-period">{p.degree.period}</p>
          <Seal className="fp-doc-seal" size={58} />
        </article>

        <div className="fp-block">
          <Stamp>Certificates</Stamp>
          <div className="fp-certs">
            {p.certificates.map((c, i) => (
              <article key={c.title} className="fp-doc fp-cert" style={{ rotate: (i ? 1.2 : -1.4) + "deg" }}>
                <Seal size={34} className="fp-cert-seal" />
                <div>
                  <p className="fp-doc-kind">{c.place}</p>
                  <h4 className="fp-cert-title">{c.title}</h4>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="fp-block">
          <Stamp>What I studied</Stamp>
          <ol className="fp-studied">
            {p.studied.map((s, i) => (
              <li key={s}>
                <span className="fp-idx">{String(i + 1).padStart(2, "0")}</span>
                {s}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="fp-leaf" aria-label="Skills">
        <Stamp>Tools</Stamp>
        <p className="fp-note">{p.skillsIntro}</p>
        <ul className="fp-tools">
          {p.tools.map((t) => (
            <li key={t.name}>
              <span className="fp-tool-mark" aria-hidden="true">{t.mark}</span>
              <span className="fp-tool-name">{t.name}</span>
              <span className="fp-tool-note">{t.note}</span>
            </li>
          ))}
        </ul>
        <div className="fp-block">
          <Stamp>Skills</Stamp>
          <ul className="fp-tags fp-tags-lg" aria-label="Skills">
            {p.skills.map((s) => (
              <li key={s} className="fp-tag">{s}</li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  )
}

/* ---------------------------------------------------------------- Projects */
function StatValue({ s }: { s: Stat }) {
  return (
    <div className="fp-stat">
      <span className="fp-stat-v">
        {s.value.toFixed(s.decimals || 0)}
        {s.suffix || ""}
      </span>
      <span className="fp-stat-l">{s.label}</span>
    </div>
  )
}

const SHOT_TILT = [-3, 2.2, -1.2]

function ProjectEntry({ pr, i, onZoom }: { pr: Project; i: number; onZoom: Zoom }) {
  return (
    <article className="fp-proj" id={"project-" + i} aria-labelledby={"project-" + i + "-t"}>
      <header className="fp-proj-head">
        <span className="fp-proj-num">{String(i + 1).padStart(2, "0")}</span>
        <div>
          <h4 id={"project-" + i + "-t"} className="fp-proj-name">{pr.name}</h4>
          <p className="fp-proj-kind">
            {pr.kind} · {pr.year}
          </p>
        </div>
      </header>
      <p className="fp-proj-tag">{pr.tagline}</p>
      <div className="fp-shots">
        {pr.images.map((src, k) => (
          <button
            key={k}
            type="button"
            className="fp-shot"
            style={{ rotate: SHOT_TILT[k % 3] + "deg" }}
            onClick={() => onZoom(pr.images, k, pr.name)}
            aria-label={`Enlarge screenshot ${k + 1} of ${pr.images.length}: ${pr.name}`}
          >
            {k === 1 ? <PaperClipSvg className="fp-shot-clip" height={40} /> : null}
            <img src={src} srcSet={srcSet(src, 600, 300)} sizes="(max-width: 720px) 84px, 96px" alt="" width={600} height={1351} loading="lazy" decoding="async" />
          </button>
        ))}
      </div>
      <dl className="fp-proj-dl">
        <dt>Challenge</dt>
        <dd>{pr.challenge}</dd>
      </dl>
      <p className="fp-proj-sum">
        <Marked text={pr.summary} />
      </p>
      {pr.stats && pr.stats.length ? (
        <div className="fp-stats">
          {pr.stats.map((s) => (
            <StatValue key={s.label} s={s} />
          ))}
        </div>
      ) : null}
      <div className="fp-links">
        {pr.links.map((l) => (
          <a key={l.href} className="fp-btn" href={l.href} {...ext}>
            {l.label.startsWith("see") ? <GitHubMark size={14} /> : <span className="fp-dot" aria-hidden="true" />}
            {l.label}
            <span className="fp-sr"> (opens in a new tab)</span>
          </a>
        ))}
      </div>
    </article>
  )
}

export function ProjectsPage({ onZoom, scroller }: PageProps) {
  const jump = (i: number) => {
    const sc = scroller.current
    const el = sc ? (sc.querySelector("#project-" + i) as HTMLElement | null) : null
    if (!sc || !el) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    sc.scrollTo({ top: el.offsetTop - 24, behavior: reduce ? "auto" : "smooth" })
  }
  return (
    <div className="fp-spread">
      <section className="fp-leaf fp-sticky" aria-label="Project index">
        <Stamp>Projects</Stamp>
        <p className="fp-note">{p.projectsNote}</p>
        <ol className="fp-index">
          {p.projects.map((pr, i) => (
            <li key={pr.name}>
              <button type="button" onClick={() => jump(i)}>
                <span className="fp-idx">{String(i + 1).padStart(2, "0")}</span>
                <span className="fp-index-name">{pr.name}</span>
                <span className="fp-index-kind">
                  {pr.kind} · {pr.year}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </section>
      <section className="fp-leaf" aria-label="Project details">
        {p.projects.map((pr, i) => (
          <ProjectEntry key={pr.name} pr={pr} i={i} onZoom={onZoom} />
        ))}
      </section>
    </div>
  )
}

/* ---------------------------------------------------------------- Contact */
export function ContactPage(_: PageProps) {
  return (
    <div className="fp-spread fp-fit">
      <section className="fp-leaf" aria-label="Letter">
        <Stamp>{p.thanks}</Stamp>
        <div className="fp-letter">
          {p.letter.split("\n\n").map((para, i) => (
            <p key={i}>{para}</p>
          ))}
          <p className="fp-sign">{p.signature}</p>
        </div>
        <ul className="fp-tags" aria-label="Open to">
          <li className="fp-tag">Full-time roles</li>
          <li className="fp-tag">Internships</li>
          <li className="fp-tag">Projects</li>
        </ul>
      </section>
      <section className="fp-leaf" aria-label="Contact details">
        <Stamp>Reach me</Stamp>
        <ul className="fp-contacts">
          <li>
            <a href={"mailto:" + p.email} className="fp-contact">
              <span className="fp-contact-ico"><MailMark /></span>
              <span className="fp-contact-k">Email</span>
              <span className="fp-contact-v">{p.email}</span>
            </a>
          </li>
          <li>
            <a href={p.github.href} className="fp-contact" {...ext}>
              <span className="fp-contact-ico"><GitHubMark /></span>
              <span className="fp-contact-k">{p.github.label}</span>
              <span className="fp-contact-v">{p.github.handle}<span className="fp-sr"> (opens in a new tab)</span></span>
            </a>
          </li>
          <li>
            <a href={p.linkedin.href} className="fp-contact" {...ext}>
              <span className="fp-contact-ico"><LinkedInMark /></span>
              <span className="fp-contact-k">{p.linkedin.label}</span>
              <span className="fp-contact-v">{p.linkedin.handle}<span className="fp-sr"> (opens in a new tab)</span></span>
            </a>
          </li>
        </ul>

        <div className="fp-block">
          <Stamp>Curriculum vitae</Stamp>
          <div className="fp-cv">
            <a className="fp-cv-sheet" href={p.cvUrl} {...ext} aria-label="Open CV, first page preview (opens in a new tab)">
              <PaperClipSvg className="fp-cv-clip" height={54} />
              <img
                src={p.cvPreview}
                srcSet={p.cvPreview.replace(".webp", "-540.webp") + " 540w, " + p.cvPreview + " 935w"}
                sizes="180px"
                alt=""
                width={935}
                height={1210}
                loading="lazy"
                decoding="async"
              />
            </a>
            <div className="fp-cv-actions">
              <a className="fp-btn fp-btn-solid" href={p.cvUrl} {...ext}>
                Open CV<span className="fp-sr"> (opens in a new tab)</span>
              </a>
              <a className="fp-btn" href={p.cvUrl} download={p.cvFileName}>
                Download CV
              </a>
              <p className="fp-note">PDF · one page</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export const PAGES = { about: AboutPage, education: EducationPage, projects: ProjectsPage, contact: ContactPage }
