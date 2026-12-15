import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { browser } from 'wxt/browser'
import '@/styles/app.css'
import { Gallery } from './gallery'

// Dev-only page (wxt.config.ts skips it in builds): open
// chrome-extension://<id>/design-system.html while `npm run dev` runs.
const ROOT_ELEMENT_ID = 'root'

const rootElement = document.getElementById(ROOT_ELEMENT_ID)
if (!rootElement) throw new Error(`#${ROOT_ELEMENT_ID} is missing from the gallery`)

document.documentElement.lang = browser.i18n.getUILanguage()

createRoot(rootElement).render(
  <StrictMode>
    <Gallery />
  </StrictMode>,
)
