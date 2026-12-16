import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import HomeApp from '../../src/home/HomeApp'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HomeApp />
  </StrictMode>,
)
