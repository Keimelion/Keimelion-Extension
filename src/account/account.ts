import { ApiError, createUsersClient } from '@keimelion/sdk/client'
import type { Locale } from '@keimelion/sdk/enums'
import { apiHttpClient } from '@/api/api-http-client'

// Background only: these calls carry the access token.

const usersClient = createUsersClient(apiHttpClient)

// The language of the account, read again each time: the web app may have changed it. null when it
// could not be read.
export async function getAccountLocale(): Promise<Locale | null> {
  try {
    const { user } = await usersClient.getProfile()
    return user.locale
  } catch (error: unknown) {
    logFailure('Account language not read', error)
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
