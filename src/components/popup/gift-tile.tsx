import { BowGlyph } from '@/components/icons'
import { cn } from '@/lib/utils'

// Static wrapped gift of the login artboard: lilac dotted paper, a ribbon cross and the bow (gift
// tokens, which stay light in dark mode). The
// web WrappedGift animates through motion and the occasion papers, which the popup does not need.
const DOTTED_PAPER = {
  background: [
    'radial-gradient(circle at 25% 25%, var(--gift-ribbon) 2.4px, transparent 3px) 0 0 / 12px 12px',
    'radial-gradient(circle at 75% 75%, var(--gift-ribbon) 2.4px, transparent 3px) 0 0 / 12px 12px',
    'var(--gift-lilac)',
  ].join(', '),
}

interface GiftTileProps {
  className?: string | undefined
}

export function GiftTile({ className }: GiftTileProps): React.JSX.Element {
  return (
    <span
      aria-hidden="true"
      style={DOTTED_PAPER}
      className={cn(
        'relative block size-16 shrink-0 -rotate-6 overflow-hidden rounded-2xl',
        className,
      )}
    >
      <span className="absolute inset-y-0 left-1/2 w-1.5 -translate-x-1/2 bg-gift-ribbon" />
      <span className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 bg-gift-ribbon" />
      <svg viewBox="0 0 100 100" className="absolute inset-0 m-auto size-[35px] text-brand">
        <BowGlyph />
      </svg>
    </span>
  )
}
