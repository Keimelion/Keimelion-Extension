import { createHttpClient } from '@keimelion/sdk/client'
import { readAccessToken } from '@/auth/auth-store'
import { renewSession } from '@/auth/session'
import { env } from '@/config/env'

// Background only. Compose it with the SDK domain factories a feature needs, e.g.
// createListsClient(apiHttpClient), so the bundle leaves the other domains out.
export const apiHttpClient = createHttpClient({
  baseUrl: env.WXT_API_URL,
  getToken: readAccessToken,
  onUnauthorized: renewSession,
})
