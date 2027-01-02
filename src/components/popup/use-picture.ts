import { useState } from 'react'

interface Picture {
  // null when there is none, or when it could not be loaded
  url: string | null
  onError: () => void
}

// A shop can refuse its pictures outside its own pages: the caller then shows its fallback.
export function usePicture(url: string | null): Picture {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  return {
    url: url === failedUrl ? null : url,
    onError: () => {
      setFailedUrl(url)
    },
  }
}
