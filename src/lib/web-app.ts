import { env } from '@/config/env'

// Pages of Keimelion-Web the popup links to (its src/lib/app-paths.ts).
export const WebAppPaths = {
  FORGOT_PASSWORD: '/auth/forgot-password',
  TERMS_OF_USE: '/legal#terms',
  PRIVACY: '/legal#privacy',
} as const

export type WebAppPath = (typeof WebAppPaths)[keyof typeof WebAppPaths]

export function buildWebAppUrl(path: WebAppPath): string {
  return new URL(path, env.WXT_WEB_APP_URL).toString()
}
