import { BowLogo, BowLogoTones } from '@/components/shared/bow-logo'
import { cn } from '@/lib/utils'

// Chrome caps a popup at 800×600: the body scrolls so the footer actions stay in view.
const POPUP_CLASS_NAME = 'flex max-h-[600px] w-[400px] flex-col bg-raised text-ink'

// A popup is as tall as its content and clips what floats over it: while the header menu is open,
// it is at least as tall as the menu with a setting unfolded. The rest fades behind the menu.
const OPEN_MENU_CLASS_NAME =
  'has-[header_[aria-haspopup=menu][data-state=open]]:min-h-[450px] has-[header_[aria-haspopup=menu][data-state=open]]:[&>:not(header)]:opacity-45'

interface PopupShellProps {
  headerAction: React.ReactNode
  children: React.ReactNode
}

export function PopupShell({ headerAction, children }: PopupShellProps): React.JSX.Element {
  return (
    <div className={cn(POPUP_CLASS_NAME, OPEN_MENU_CLASS_NAME)}>
      <header className="flex h-13 shrink-0 items-center justify-between px-4 shadow-[inset_0_-1px_0_var(--sunken)]">
        <BowLogo tone={BowLogoTones.BRAND} hasWordmark className="text-lg" />
        {headerAction}
      </header>
      {children}
    </div>
  )
}

interface PopupSectionProps {
  className?: string | undefined
  children: React.ReactNode
}

export function PopupBody({ className, children }: PopupSectionProps): React.JSX.Element {
  return (
    <main className={cn('flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto p-4', className)}>
      {children}
    </main>
  )
}

export function PopupFooter({ className, children }: PopupSectionProps): React.JSX.Element {
  return (
    <footer
      className={cn(
        'flex shrink-0 flex-col gap-2 px-4 pt-3 pb-4 shadow-[inset_0_1px_0_var(--sunken)]',
        className,
      )}
    >
      {children}
    </footer>
  )
}
