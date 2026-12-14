import { useCallback, useEffect, useState } from 'react'
import { ClientErrorCode } from '@keimelion/sdk/client'
import type { LoginRequestInput } from '@keimelion/sdk/schemas'
import { requestLogin, requestLogout, requestSessionState } from './session-messages'
import { SessionStatuses } from './session-state'
import type { SessionState } from './session-state'

const UNREACHABLE_STATE: SessionState = { status: SessionStatuses.UNREACHABLE }

export interface Session {
  // null until the background has answered
  state: SessionState | null
  // Resolves the error code of a refused login, null once signed in
  login: (input: LoginRequestInput) => Promise<string | null>
  logout: () => Promise<void>
  retry: () => Promise<void>
}

export function useSession(): Session {
  const [state, setState] = useState<SessionState | null>(null)

  const retry = useCallback(async (): Promise<void> => {
    setState(null)
    setState(await readStateOrUnreachable(requestSessionState))
  }, [])

  const login = useCallback(async (input: LoginRequestInput): Promise<string | null> => {
    const result = await requestLogin(input).catch(() => null)
    // The background replies null when it failed unexpectedly
    if (!result) return ClientErrorCode.INVALID_RESPONSE
    if (!result.isSuccess) return result.errorCode
    setState(result.state)
    return null
  }, [])

  const logout = useCallback(async (): Promise<void> => {
    setState(await readStateOrUnreachable(requestLogout))
  }, [])

  useEffect(() => {
    let isActive = true
    void readStateOrUnreachable(requestSessionState).then((nextState) => {
      if (isActive) setState(nextState)
    })
    return () => {
      isActive = false
    }
  }, [])

  return { state, login, logout, retry }
}

async function readStateOrUnreachable(
  request: () => Promise<SessionState | null>,
): Promise<SessionState> {
  try {
    return (await request()) ?? UNREACHABLE_STATE
  } catch {
    return UNREACHABLE_STATE
  }
}
