// Copied from Keimelion-Web src/components/icons/chevron-right-icon.tsx, keep in sync.
import { LineIcon, LineIconWeights } from './line-icon'
import type { LineIconProps } from './line-icon'

export function ChevronRightIcon({
  weight = LineIconWeights.REGULAR,
  ...props
}: LineIconProps): React.JSX.Element {
  return (
    <LineIcon weight={weight} {...props}>
      <path d="M28 18l18 18-18 18" />
    </LineIcon>
  )
}
