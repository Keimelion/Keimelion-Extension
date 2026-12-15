import { CloseIcon } from '@/components/icons'
import type { LineIconProps } from '@/components/icons'

interface PopupAlertProps {
  icon?: React.ComponentType<LineIconProps>
  title?: string | undefined
  children: React.ReactNode
}

// Error banner of the extension artboards (02, 15, 16). The web Callout has no danger tone, and
// copied components stay as they are: this one belongs to the extension.
export function PopupAlert({
  icon: Icon = CloseIcon,
  title,
  children,
}: PopupAlertProps): React.JSX.Element {
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-[14px] bg-danger-soft p-3 text-small text-danger-deep"
    >
      <Icon className="mt-px size-4 text-danger" />
      <p>
        {title === undefined ? null : <b>{title} </b>}
        {children}
      </p>
    </div>
  )
}
