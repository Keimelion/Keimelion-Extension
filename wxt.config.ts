import { defineConfig } from 'wxt'

// Match patterns carry no port: Firefox rejects them, and Chrome then matches every port.
function buildApiHostPermission(apiUrl: string | undefined): string {
  if (!apiUrl) throw new Error('WXT_API_URL is required, see .env.example')
  const { protocol, hostname } = new URL(apiUrl)
  return `${protocol}//${hostname}/*`
}

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  imports: false,
  manifest: () => ({
    name: '__MSG_extension_name__',
    description: '__MSG_extension_description__',
    default_locale: 'en',
    permissions: ['storage'],
    host_permissions: [buildApiHostPermission(import.meta.env.WXT_API_URL)],
  }),
})
