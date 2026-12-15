import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'wxt'

// Dev-only page showing every component (src/entrypoints/design-system): never in a store build.
const DESIGN_SYSTEM_ENTRYPOINT = 'design-system'

// Match patterns carry no port: Firefox rejects them, and Chrome then matches every port.
function buildApiHostPermission(apiUrl: string | undefined): string {
  if (!apiUrl) throw new Error('WXT_API_URL is required, see .env.example')
  const { protocol, hostname } = new URL(apiUrl)
  return `${protocol}//${hostname}/*`
}

export default defineConfig({
  // `@/` is src/, as in Keimelion-Web: components copied from it keep their imports.
  srcDir: 'src',
  publicDir: 'public',
  modules: ['@wxt-dev/module-react'],
  imports: false,
  // WXT's default (3000) is the API's port in dev.
  dev: { server: { port: 3100 } },
  vite: () => ({ plugins: [tailwindcss()] }),
  hooks: {
    'entrypoints:resolved': (wxt, entrypoints) => {
      if (wxt.config.command !== 'build') return
      for (const entrypoint of entrypoints) {
        if (entrypoint.name === DESIGN_SYSTEM_ENTRYPOINT) entrypoint.skipped = true
      }
    },
  },
  manifest: () => ({
    name: '__MSG_extension_name__',
    description: '__MSG_extension_description__',
    default_locale: 'en',
    // activeTab + scripting: the product reader runs only in the tab the popup was opened on,
    // with no host permission and no install warning.
    permissions: ['storage', 'activeTab', 'scripting'],
    host_permissions: [buildApiHostPermission(import.meta.env.WXT_API_URL)],
  }),
})
