import { LineIcon, LineIconWeights } from './line-icon'
import type { LineIconProps } from './line-icon'

export function LogOutIcon({
  weight = LineIconWeights.REGULAR,
  ...props
}: LineIconProps): React.JSX.Element {
  return (
    <LineIcon weight={weight} {...props}>
      <path d="M30 16H16v40h14" />
      <path d="M42 24l12 12-12 12" />
      <path d="M54 36H28" />
    </LineIcon>
  )
}
