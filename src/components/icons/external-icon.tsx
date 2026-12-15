// Copied from Keimelion-Web src/components/icons/external-icon.tsx, keep in sync.
import { LineIcon, LineIconWeights } from './line-icon'
import type { LineIconProps } from './line-icon'

export function ExternalIcon({
  weight = LineIconWeights.REGULAR,
  ...props
}: LineIconProps): React.JSX.Element {
  return (
    <LineIcon weight={weight} {...props}>
      <path d="M30 18H18v36h36V42" />
      <path d="M40 16h16v16" />
      <path d="M56 16L34 38" />
    </LineIcon>
  )
}
