import { useCallback, useEffect, useState } from 'react'
import { requestLists } from './gift-messages'
import type { GiftResult, ListOptions } from './gift-results'

export interface Lists {
  // null until the background has answered
  result: GiftResult<ListOptions> | null
  reload: () => Promise<void>
}

// The lists the user can add to, read once when the popup opens.
export function useLists(): Lists {
  const [result, setResult] = useState<GiftResult<ListOptions> | null>(null)

  const reload = useCallback(async (): Promise<void> => {
    setResult(null)
    setResult(await requestLists())
  }, [])

  useEffect(() => {
    let isActive = true
    void requestLists().then((nextResult) => {
      if (isActive) setResult(nextResult)
    })
    return () => {
      isActive = false
    }
  }, [])

  return { result, reload }
}
