import * as React from "react"
import { FrostedFolderLookbook, type FolderHandle, type FolderSheet } from "@/components/ui/frosted-folder-lookbook"
import { FilePage } from "@/components/file-page"
import { PREVIEWS } from "@/components/previews"
import { portfolio } from "@/data/portfolio"

const ids = portfolio.sections.map((s) => s.id as string)
const hashIndex = () => ids.indexOf(window.location.hash.replace(/^#/, ""))
const setHash = (i: number | null, push = false) => {
  const url = window.location.pathname + window.location.search + (i === null ? "" : "#" + ids[i])
  if (push) window.history.pushState(null, "", url)
  else window.history.replaceState(null, "", url)
}

const sheets: FolderSheet[] = portfolio.sections.map((s) => {
  const Preview = PREVIEWS[s.id]
  return { preview: <Preview />, alt: s.alt, code: s.code, title: s.title, detail: s.detail }
})

type PageState = { index: number; open: boolean; mode: "flip" | "fade" }

export default function App() {
  const initial = React.useMemo(() => hashIndex(), [])
  const folder = React.useRef<FolderHandle>(null)
  const [folderOpen, setFolderOpen] = React.useState(initial >= 0)
  const [page, setPage] = React.useState<PageState | null>(initial >= 0 ? { index: initial, open: true, mode: "fade" } : null)
  const pageRef = React.useRef(page)
  pageRef.current = page

  const openPage = React.useCallback((index: number) => {
    setPage({ index, open: true, mode: "flip" })
    setHash(index, true)
  }, [])

  // starts the closing animation; the page stays mounted until FilePage calls onClosed
  const requestClose = React.useCallback(() => {
    setPage((p) => (p && p.open ? { ...p, open: false } : p))
  }, [])

  // the animation is over: unmount, clear the hash, hand focus back to the print
  const onClosed = React.useCallback(() => {
    const p = pageRef.current
    setPage(null)
    if (hashIndex() >= 0) setHash(null)
    if (p) returnFocus.current = p.index
  }, [])
  // once the page is gone and the folder is interactive again, focus goes back to the print
  const returnFocus = React.useRef<number | null>(null)
  React.useEffect(() => {
    if (page !== null || returnFocus.current === null) return
    const i = returnFocus.current
    returnFocus.current = null
    folder.current?.getSheet(i)?.el.focus({ preventScroll: true })
  }, [page])

  const navigate = React.useCallback((index: number) => {
    setPage((p) => (p ? { ...p, index } : p))
    setHash(index)
  }, [])

  // back/forward and hand-edited hashes
  React.useEffect(() => {
    const onHash = () => {
      const i = hashIndex()
      const p = pageRef.current
      if (i >= 0) {
        setFolderOpen(true)
        if (!p || !p.open) setPage({ index: i, open: true, mode: "fade" })
        else if (p.index !== i) setPage({ ...p, index: i })
      } else if (p && p.open) {
        setPage({ ...p, open: false })
      }
    }
    window.addEventListener("hashchange", onHash)
    window.addEventListener("popstate", onHash)
    return () => {
      window.removeEventListener("hashchange", onHash)
      window.removeEventListener("popstate", onHash)
    }
  }, [])

  const c = portfolio.cover
  return (
    <main>
      <h1 className="sr-only">
        {portfolio.name}, {portfolio.role}: portfolio
      </h1>
      <div inert={page !== null}>
        <FrostedFolderLookbook
          ref={folder}
          title={c.title}
          subtitle={c.subtitle}
          line={c.line}
          footer={c.footer}
          wordmark=""
          openLabel={c.openLabel}
          closeLabel={c.closeLabel}
          tint="#62c8d4"
          paper="#f3f7f9"
          background="#090a08"
          sheets={sheets}
          defaultOpen={initial >= 0}
          open={folderOpen}
          onOpenChange={setFolderOpen}
          onSheetSelect={openPage}
          hiddenSheet={page ? page.index : null}
          suspended={page !== null}
        />
      </div>
      {page ? (
        <FilePage
          index={page.index}
          open={page.open}
          mode={page.mode}
          getOrigin={(i) => (folderOpen ? folder.current?.getSheet(i) ?? null : null)}
          onRequestClose={requestClose}
          onClosed={onClosed}
          onNavigate={navigate}
        />
      ) : null}
    </main>
  )
}
