import { useEffect } from 'react'
import { syncAccountLocale } from './account-locale'

// Aligns the language with the account of the signed-in user, once per user. null: nobody is signed
// in, or the session cannot reach the API for now.
export function useAccountLocale(signedInUserId: string | null): void {
  useEffect(() => {
    if (signedInUserId !== null) void syncAccountLocale()
  }, [signedInUserId])
}
