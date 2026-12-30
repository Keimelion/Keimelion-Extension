import { ApiError, createUsersClient } from '@keimelion/sdk/client'
import type { Locale } from '@keimelion/sdk/enums'
import { apiHttpClient } from '@/api/api-http-client'
import { updateSessionUser } from '@/auth/session'
import type { Account } from './account-messages'

// Background only: these calls carry the access token.

const usersClient = createUsersClient(apiHttpClient)

// The account, read again each time: the web app may have changed it. The session keeps its user, so
// the next popup opens with it. null when it could not be read.
export async function getAccount(): Promise<Account | null> {
  try {
    const { user } = await usersClient.getProfile()
    await updateSessionUser(user)
    return { locale: user.locale, user }
  } catch (error: unknown) {
    logFailure('Account not read', error)
    return null
  }
}

// Resolves whether the account took the language.
export async function saveAccountLocale(locale: Locale): Promise<boolean> {
  try {
    await usersClient.updateProfile({ locale })
    return true
  } catch (error: unknown) {
    logFailure('Account language not saved', error)
    return false
  }
}

function logFailure(message: string, error: unknown): void {
  console.warn(message, error instanceof ApiError ? error.code : error)
}
