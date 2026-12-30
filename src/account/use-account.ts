import { useEffect, useState } from 'react'
import type { SessionUser } from '@/auth/auth-store'
import { syncAccount } from './account-locale'

// Reads the account of the signed-in user again, once per user: aligns the language with it and
// returns the user as it is now, null until then. signedInUserId is null when nobody is signed in,
// or when the session cannot reach the API for now.
export function useAccount(signedInUserId: string | null): SessionUser | null {
  const [user, setUser] = useState<SessionUser | null>(null)

  useEffect(() => {
    if (signedInUserId === null) return
    let isActive = true
    void syncAccount().then((accountUser) => {
      if (isActive) setUser(accountUser)
    })
    return () => {
      isActive = false
    }
  }, [signedInUserId])

  return user?.id === signedInUserId ? user : null
}
