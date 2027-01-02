// Copied from Keimelion-Web src/components/shared/paper-edge/paper-edge.tsx, keep in sync.
import { useId } from 'react'
import { getOccasionPaper, OCCASION_PAPER_CLASS_NAMES } from '@/lib/occasions/occasion-paper'
import { cn } from '@/lib/utils'

export const PaperEdgeVariants = {
  RIBBON: 'ribbon',
  BITES: 'bites',
} as const

export type PaperEdgeVariant = (typeof PaperEdgeVariants)[keyof typeof PaperEdgeVariants]

interface PaperEdgeProps {
  occasionSlug: string | null
  variant?: PaperEdgeVariant
}

const DOT_PATTERN_SIZE = 14
const RIBBON_DOT_RADIUS = 2
const BITE_CENTER = DOT_PATTERN_SIZE / 2
const BITE_RADIUS = 3.3
const EDGE_LINE_HEIGHT = 3

export function PaperEdge({
  occasionSlug,
  variant = PaperEdgeVariants.RIBBON,
}: PaperEdgeProps): React.JSX.Element {
  const patternId = useId()
  const paperFill = OCCASION_PAPER_CLASS_NAMES[getOccasionPaper(occasionSlug)].paperFill
  const isRibbon = variant === PaperEdgeVariants.RIBBON
  return (
    <svg
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-x-0 bottom-0 w-full',
        isRibbon ? 'h-[18px]' : 'h-3.5 brightness-[0.97]',
      )}
    >
      <defs>
        <pattern
          id={patternId}
          width={DOT_PATTERN_SIZE}
          height={DOT_PATTERN_SIZE}
          patternUnits="userSpaceOnUse"
        >
          <rect width={DOT_PATTERN_SIZE} height={DOT_PATTERN_SIZE} className={paperFill} />
          {isRibbon ? <RibbonDots /> : <Bite />}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      {isRibbon ? (
        <rect width="100%" height={EDGE_LINE_HEIGHT} className="fill-gift-ribbon" />
      ) : null}
    </svg>
  )
}

function RibbonDots(): React.JSX.Element {
  return (
    <>
      <circle cx="3.5" cy="3.5" r={RIBBON_DOT_RADIUS} className="fill-gift-ribbon" />
      <circle cx="10.5" cy="10.5" r={RIBBON_DOT_RADIUS} className="fill-gift-ribbon" />
    </>
  )
}

function Bite(): React.JSX.Element {
  return <circle cx={BITE_CENTER} cy={BITE_CENTER} r={BITE_RADIUS} className="fill-raised" />
}
