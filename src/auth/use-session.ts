import { useCallback, useEffect, useState } from 'react'
import { ClientErrorCode } from '@keimelion/sdk/client'
import type { LoginRequestInput, RegisterRequestInput } from '@keimelion/sdk/schemas'
import {
  requestLogin,
  requestLogout,
  requestRegister,
  requestSessionState,
} from './session-messages'
import { SessionStatuses } from './session-state'
import type { AuthFailure, AuthResult, SessionState } from './session-state'

const UNREACHABLE_STATE: SessionState = { status: SessionStatuses.UNREACHABLE }

// The background replies null when it failed unexpectedly
const UNEXPECTED_FAILURE: AuthFailure = {
  isSuccess: false,
  errorCode: ClientErrorCode.INVALID_RESPONSE,
  rejectedFields: [],
}

export interface Session {
  // null until the background has answered
  state: SessionState | null
  // Resolves the error code of a refused login, null once signed in
  login: (input: LoginRequestInput) => Promise<string | null>
  // Resolves why the signup was refused, null once signed in
  register: (input: RegisterRequestInput) => Promise<AuthFailure | null>
  logout: () => Promise<void>
  retry: () => Promise<void>
}

export function useSession(): Session {
  const [state, setState] = useState<SessionState | null>(null)

  const retry = useCallback(async (): Promise<void> => {
    setState(null)
    setState(await readStateOrUnreachable(requestSessionState))
  }, [])

  const openSession = useCallback(
    async (request: () => Promise<AuthResult>): Promise<AuthFailure | null> => {
      const result = (await request().catch(() => null)) ?? UNEXPECTED_FAILURE
      if (!result.isSuccess) return result
      setState(result.state)
      return null
    },
    [],
  )

  const login = useCallback(
    async (input: LoginRequestInput): Promise<string | null> => {
      const failure = await openSession(() => requestLogin(input))
      return failure?.errorCode ?? null
    },
    [openSession],
  )

  const register = useCallback(
    (input: RegisterRequestInput): Promise<AuthFailure | null> =>
      openSession(() => requestRegister(input)),
    [openSession],
  )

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

  return { state, login, register, logout, retry }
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
