// The web app's dark theme hangs on a `.dark` class (globals.css). The extension has no theme
// setting yet: it follows the system, so a later setting only needs to change this source.
const DARK_CLASS_NAME = 'dark'
const DARK_SCHEME_QUERY = '(prefers-color-scheme: dark)'

export function followSystemTheme(root: HTMLElement): () => void {
  const darkScheme = window.matchMedia(DARK_SCHEME_QUERY)
  const apply = (): void => {
    root.classList.toggle(DARK_CLASS_NAME, darkScheme.matches)
  }
  apply()
  darkScheme.addEventListener('change', apply)
  return () => {
    darkScheme.removeEventListener('change', apply)
  }
}
