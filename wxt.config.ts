import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'wxt'

// Dev-only page showing every component (src/entrypoints/design-system): never in a store build.
const DESIGN_SYSTEM_ENTRYPOINT = 'design-system'

const PRODUCTION_MODE = 'production'
const FIREFOX = 'firefox'

// Public key giving unpacked builds a stable id, dhljfjncmajjlagkclnddfdmidcagoab: the web app's
// NEXT_PUBLIC_EXTENSION_ID in dev. Never in a store build, which the store refuses with a key and
// gives its own id. Not a secret: an unpacked extension needs no private key.
const DEV_MANIFEST_KEY =
  'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA6ugWytVG8Z4bmkfQRZYc1FnGRZ5pg9vh+e5I4kaBL7khw3thTelDN7eTlYI+vuMF55X5DnDa5bTMsCkV78iRs4AJvSFNPtXUMtFn4i4srUQ5z+TWxsdz5NTXlZeKbj8Hm50xCuH0dkd+8h6wWGiQcPhAXwCSZUwtSqZnW+N2DZFVKOR+k14mDOehXHlvDoIcwJSykcPhBUOoJ1HmiazrvfNBTPox4aYBbcwltChkHWEj1VnMmbmR6oGjTlNn1+VkOSazBSqtGw6AuzR/l6CBGoSzTq3Du4ioW9r79oud/xgUq0+IAWle2yWdLaG/65xYnBnVv6Q1xwUM0kiZGqQUbwIDAQAB'

// Match patterns carry no port: Firefox rejects them, and Chrome then matches every port.
function buildMatchPattern(name: string, url: string | undefined): string {
  if (!url) throw new Error(`${name} is required, see .env.example`)
  const { protocol, hostname } = new URL(url)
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
  manifest: ({ mode, browser }) => ({
    name: '__MSG_extension_name__',
    description: '__MSG_extension_description__',
    default_locale: 'en',
    // activeTab + scripting: the product reader runs only in the tab the popup was opened on,
    // with no host permission and no install warning.
    permissions: ['storage', 'activeTab', 'scripting'],
    host_permissions: [buildMatchPattern('WXT_API_URL', import.meta.env.WXT_API_URL)],
    // Lets the signed-in web app hand the extension a session (no install warning). Chrome only:
    // Firefox does not open externally_connectable to web pages.
    ...(browser === FIREFOX
      ? {}
      : {
          externally_connectable: {
            matches: [buildMatchPattern('WXT_WEB_APP_URL', import.meta.env.WXT_WEB_APP_URL)],
          },
        }),
    ...(mode === PRODUCTION_MODE ? {} : { key: DEV_MANIFEST_KEY }),
  }),
})
