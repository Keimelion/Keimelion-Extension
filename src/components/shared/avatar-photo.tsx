// Copied from Keimelion-Web src/components/shared/avatar-photo.tsx, keep in sync.
import { AvatarImage } from '@/components/ui/avatar'

const DECORATIVE_ALT = ''

interface AvatarPhotoProps {
  src: string | null
}

export function AvatarPhoto({ src }: AvatarPhotoProps): React.JSX.Element | null {
  if (src === null) return null
  return <AvatarImage src={src} alt={DECORATIVE_ALT} />
}
