import { cn } from '@/lib/utils'

interface SwitchScreenButtonProps {
  onClick: () => void
  className?: string | undefined
  children: React.ReactNode
}

// Moves between the login and signup screens: styled as the popup's links, it stays in the popup.
export function SwitchScreenButton({
  onClick,
  className,
  children,
}: SwitchScreenButtonProps): React.JSX.Element {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'cursor-pointer rounded-sm font-bold text-brand underline underline-offset-3 outline-none focus-ring hover:text-brand-deep dark:hover:text-brand',
        className,
      )}
    >
      {children}
    </button>
  )
}
