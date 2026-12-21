import { crossFadeThemeChange } from './theme/theme-settings'

// Inside `:is()`, a browser that does not know the pseudo-class matches nothing instead of throwing.
const PAGE_FADE_SELECTOR = ':is(:active-view-transition)'

// Cross-fades any change of the whole page, as the web app does for its theme.
export function crossFadePage(applyChange: () => void): void {
  crossFadeThemeChange(applyChange)
}

// While the page cross-fades, the browser sends every click to the root element.
export function isPageFading(): boolean {
  return document.querySelector(PAGE_FADE_SELECTOR) !== null
}
