import { createHttpClient } from '@keimelion/sdk/client'
import { readAccessToken } from '@/src/auth/auth-store'
import { renewSession } from '@/src/auth/session'
import { env } from '@/src/config/env'

// Background only. Compose it with the SDK domain factories a feature needs, e.g.
// createListsClient(apiHttpClient), so the bundle leaves the other domains out.
export const apiHttpClient = createHttpClient({
  baseUrl: env.WXT_API_URL,
  getToken: readAccessToken,
  onUnauthorized: renewSession,
})
