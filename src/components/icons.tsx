import type { FactIcon } from "@/data/portfolio"

const P = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" } as const

export function FactGlyph({ icon }: { icon: FactIcon }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...P}>
      {icon === "book" ? <path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5zM12 6v13.5" /> : null}
      {icon === "mountain" ? <path d="M3 19l6.5-11 4 6.5 2.5-3.5L21 19zM8 11.5l1.5 1.5 1.5-1" /> : null}
      {icon === "camera" ? (
        <>
          <path d="M4 8h3.5L9 6h6l1.5 2H20v10H4z" />
          <circle cx="12" cy="13" r="3.2" />
        </>
      ) : null}
      {icon === "globe" ? (
        <>
          <circle cx="12" cy="12" r="8" />
          <path d="M4 12h16M12 4c2.5 2.5 2.5 13.5 0 16M12 4c-2.5 2.5-2.5 13.5 0 16" />
        </>
      ) : null}
      {icon === "heart" ? <path d="M12 19s-7-4.4-7-9.2A3.8 3.8 0 0 1 12 8a3.8 3.8 0 0 1 7 1.8C19 14.6 12 19 12 19z" /> : null}
      {icon === "pencil" ? <path d="M5 19l1-4L16 5l3 3L9 18zM14 7l3 3" /> : null}
      {icon === "chess" ? (
        <>
          {/* a knight */}
          <path d="M7.5 19h9M8.5 19c0-2.6 1.2-4.1 3-5.6-1.8.2-3 .8-4 1.7L6 13.4c1.2-2.7 2.6-5.6 5-7.4V4.5l1.6 1.3C16 6.4 17 10 16.4 13.8L16 19" />
          <circle cx="10.6" cy="8.9" r=".55" fill="currentColor" stroke="none" />
        </>
      ) : null}
    </svg>
  )
}

export function GitHubMark({ size = 20 }: { size?: number }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} aria-hidden="true" fill="currentColor">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  )
}

export function LinkedInMark({ size = 20 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="currentColor">
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" />
    </svg>
  )
}

export function MailMark({ size = 20 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" {...P}>
      <rect x="3" y="5.5" width="18" height="13" rx="1.5" />
      <path d="M3.5 6.5L12 13l8.5-6.5" />
    </svg>
  )
}

export function PaperClipSvg({ className, height = 64 }: { className?: string; height?: number }) {
  return (
    <svg className={className} viewBox="0 0 24 94" width={height * (24 / 94)} height={height} aria-hidden="true">
      <defs>
        <linearGradient id="fp-clip-metal" x1="0" y1="0" x2="1" y2="0" gradientTransform="rotate(18 .5 .5)">
          <stop offset="0" stopColor="#8fa1a6" />
          <stop offset=".3" stopColor="#f6fbfc" />
          <stop offset=".5" stopColor="#7c8d92" />
          <stop offset=".72" stopColor="#eef6f7" />
          <stop offset="1" stopColor="#6d7d82" />
        </linearGradient>
      </defs>
      <path d="M9 26V72a4.5 4.5 0 0 0 9 0V12a8 8 0 0 0-16 0V80a10 10 0 0 0 20 0V30" fill="none" stroke="url(#fp-clip-metal)" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  )
}

/** Binder clip seen from above, gripping the top edge of a sheet: jaw at the bottom, wire handles up. */
export function BinderClipSvg({ className, width = 56 }: { className?: string; width?: number }) {
  return (
    <svg className={className} viewBox="0 0 64 100" width={width} height={width * (100 / 64)} aria-hidden="true">
      <defs>
        <linearGradient id="fp-bc-wire" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f3f8f9" />
          <stop offset=".5" stopColor="#8b9a9f" />
          <stop offset="1" stopColor="#dfe9eb" />
        </linearGradient>
        <linearGradient id="fp-bc-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c3134" />
          <stop offset=".35" stopColor="#0c0e0f" />
          <stop offset="1" stopColor="#1b1f21" />
        </linearGradient>
      </defs>
      <path d="M17 62C20 42 26 30 23.5 17a9 9 0 1 1 17 0C38 30 44 42 47 62" fill="none" stroke="url(#fp-bc-wire)" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M5 58h54v32a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5z" fill="url(#fp-bc-body)" />
      <rect x="5" y="66" width="54" height="7" fill="#fff" opacity=".16" />
      <path d="M5 58h54" stroke="#3b4246" strokeWidth="1.4" />
    </svg>
  )
}
