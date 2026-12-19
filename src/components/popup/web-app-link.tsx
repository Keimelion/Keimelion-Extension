import { ExternalIcon } from '@/components/icons'
import { useTranslate } from '@/lib/i18n/use-translate'
import { cn } from '@/lib/utils'
import { buildWebAppUrl } from '@/lib/web-app'
import type { WebAppPath } from '@/lib/web-app'

interface WebAppLinkProps {
  path: WebAppPath
  // The ↗ of the artboards, on links that lead away from the current task
  hasExternalIcon: boolean
  className?: string | undefined
  children: React.ReactNode
}

// Opens a Keimelion web page in a new tab (the popup closes on its own).
export function WebAppLink({
  path,
  hasExternalIcon,
  className,
  children,
}: WebAppLinkProps): React.JSX.Element {
  const t = useTranslate()
  return (
    <a
      href={buildWebAppUrl(path)}
      target="_blank"
      rel="noreferrer"
      className={cn(
        'inline-flex items-center gap-1 rounded-sm font-bold text-brand outline-none focus-ring hover:underline hover:underline-offset-3',
        className,
      )}
    >
      {children}
      {hasExternalIcon ? <ExternalIcon className="size-3.5 text-muted-foreground" /> : null}
      <span className="sr-only">({t('common.opens_in_new_tab')})</span>
    </a>
  )
}
