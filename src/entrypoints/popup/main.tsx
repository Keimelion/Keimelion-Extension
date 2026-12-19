import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { chosenMessages } from '@/lib/i18n/messages'
import { readLocale, restoreLocale } from '@/lib/i18n/locale'
import { applyTheme, restoreThemeSetting } from '@/lib/theme/theme'
import '@/styles/app.css'
import { App } from './App'

const ROOT_ELEMENT_ID = 'root'

async function openPopup(): Promise<void> {
  const rootElement = document.getElementById(ROOT_ELEMENT_ID)
  if (!rootElement) throw new Error(`#${ROOT_ELEMENT_ID} is missing from the popup`)

  // Before the first render, so the popup never flashes in another theme or language. A setting
  // that cannot be read leaves the browser's.
  await Promise.allSettled([restoreThemeSetting(), restoreLocale()])
  applyTheme(document.documentElement)
  applyDocumentLanguage()
  chosenMessages.subscribe(applyDocumentLanguage)

  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

function applyDocumentLanguage(): void {
  document.documentElement.lang = readLocale()
}

void openPopup()
