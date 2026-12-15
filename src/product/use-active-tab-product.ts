import { useEffect, useState } from 'react'
import { readActiveTabProduct } from './read-active-tab'
import type { ProductDraft } from './product-draft'

export const PageReadStatuses = {
  READING: 'reading',
  // The page was read: the draft may still hold no product field.
  READ: 'read',
  // The page cannot be read (browser page, store, script refused).
  UNREADABLE: 'unreadable',
} as const

export type PageRead =
  | { status: typeof PageReadStatuses.READING }
  | { status: typeof PageReadStatuses.READ; draft: ProductDraft }
  | { status: typeof PageReadStatuses.UNREADABLE }

// Reads the active tab once, when the popup opens.
export function useActiveTabProduct(): PageRead {
  const [pageRead, setPageRead] = useState<PageRead>({ status: PageReadStatuses.READING })

  useEffect(() => {
    let isActive = true
    void readActiveTabProduct().then((draft) => {
      if (!isActive) return
      setPageRead(
        draft === null
          ? { status: PageReadStatuses.UNREADABLE }
          : { status: PageReadStatuses.READ, draft },
      )
    })
    return () => {
      isActive = false
    }
  }, [])

  return pageRead
}
