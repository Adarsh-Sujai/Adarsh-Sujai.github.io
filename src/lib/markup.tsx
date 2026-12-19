import * as React from "react"

/** Renders `*phrase*` as an underline and `[phrase]` as a highlighter mark. */
export function Marked({ text }: { text: string }) {
  const parts: React.ReactNode[] = []
  const re = /\*([^*]+)\*|\[([^\]]+)\]/g
  let last = 0
  let m: RegExpExecArray | null
  let k = 0
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index))
    if (m[1] !== undefined) parts.push(<span key={k++} className="fp-under">{m[1]}</span>)
    else parts.push(<mark key={k++} className="fp-mark">{m[2]}</mark>)
    last = m.index + m[0].length
  }
  if (last < text.length) parts.push(text.slice(last))
  return <>{parts}</>
}

export const ext = { target: "_blank", rel: "noopener noreferrer" } as const
