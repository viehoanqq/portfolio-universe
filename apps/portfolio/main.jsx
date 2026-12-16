import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import PortfolioApp from '../../src/portfolio/PortfolioApp'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <PortfolioApp />
  </StrictMode>,
)
