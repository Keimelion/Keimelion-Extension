// Copied from Keimelion-Web src/components/icons/bookmark-icon.tsx, keep in sync.
import { LineIcon, LineIconWeights } from './line-icon'
import type { LineIconProps } from './line-icon'

export function BookmarkIcon({
  weight = LineIconWeights.REGULAR,
  ...props
}: LineIconProps): React.JSX.Element {
  return (
    <LineIcon weight={weight} {...props}>
      <path d="M22 12h28a4 4 0 0 1 4 4v44L36 48 18 60V16a4 4 0 0 1 4-4z" />
    </LineIcon>
  )
}
