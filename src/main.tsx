import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./index.css"
import App from "./App"

const root = createRoot(document.getElementById("root")!)

// /?og on the dev server shows the link-preview scene; the check is removed from production builds
if (import.meta.env.DEV && new URLSearchParams(window.location.search).has("og")) {
  import("./og-card").then(({ default: OgCard }) => root.render(<OgCard />))
} else {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
