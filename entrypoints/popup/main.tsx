import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { browser } from 'wxt/browser'
import { App } from './App'
import './style.css'

const ROOT_ELEMENT_ID = 'root'

const rootElement = document.getElementById(ROOT_ELEMENT_ID)
if (!rootElement) throw new Error(`#${ROOT_ELEMENT_ID} is missing from the popup`)

document.documentElement.lang = browser.i18n.getUILanguage()

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
