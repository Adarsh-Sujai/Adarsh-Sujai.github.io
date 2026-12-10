import MarginaliaPortfolioTemplate from "@/components/ui/marginalia-portfolio-template"
import { portfolio } from "@/data/portfolio"

export default function App() {
  return <MarginaliaPortfolioTemplate {...portfolio} />
}
