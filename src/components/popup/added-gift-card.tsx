import { useId, useState } from 'react'
import { OccasionIcon } from '@/components/shared/occasion-icon'
import { PaperEdge, PaperEdgeVariants } from '@/components/shared/paper-edge'
import { TyingBow } from '@/components/shared/tying-bow'
import { GiftPaperPattern } from '@/components/shared/wrapped-gift/gift-paper-pattern'
import type { ListOption } from '@/gifts/gift-results'
import { GiftPatterns } from '@/lib/occasions/gift-pattern'
import {
  OCCASION_PAPER_CLASS_NAMES,
  OccasionPapers,
  getOccasionPaper,
} from '@/lib/occasions/occasion-paper'
import { OCCASION_SHAPE_BY_PAPER } from '@/lib/occasions/occasion-shape'
import { pickRandomGiftWrap } from '@/lib/occasions/random-gift-wrap'
import type { GiftWrap } from '@/lib/occasions/random-gift-wrap'
import { cn } from '@/lib/utils'
import { layOutCopies } from './added-gift-layout'
import type { CopyPlacement } from './added-gift-layout'
import { GIFT_SETTLED_S } from './added-gift-timing'
import { usePicture } from './use-picture'

const DEFAULT_WRAP: GiftWrap = { paper: OccasionPapers.MUSTARD, pattern: GiftPatterns.DOTS }

// Distances in px from the middle of the card to the left side of each element
const NEIGHBOUR_LEFT = -204
const NEIGHBOUR_RIGHT = 76
const NEIGHBOUR_SHIFT = 70
// How much further than the copies the neighbours move, to keep a gap
const NEIGHBOUR_GAP = 4
const PICTURE_BOW_LEFT = 34
const WRAP_BOW_LEFT = -36
const QUANTITY_LEFT = 16

const PICTURE_BOW_TURN_DEGREES = 14

const WRAP_SIZE = 128
const WRAP_RIBBON_WIDTH = 8
const WRAP_RIBBON_OFFSET = (WRAP_SIZE - WRAP_RIBBON_WIDTH) / 2

interface AddedGiftCardProps {
  list: Pick<ListOption, 'title' | 'occasionSlug'>
  imageUrl: string | null
  // Copies wanted in the list
  quantity: number
}

// Decorative: the gift lands among those of the list, then a bow is tied on it. What happened is told by
// the status message next to it.
export function AddedGiftCard({ list, imageUrl, quantity }: AddedGiftCardProps): React.JSX.Element {
  const picture = usePicture(imageUrl)
  const [wrap] = useState(() => pickRandomGiftWrap(DEFAULT_WRAP))
  const { copies, spread } = layOutCopies(quantity)
  const isWrapped = picture.url === null
  const frontTurn = copies[0]?.turnDegrees ?? 0
  return (
    <div aria-hidden="true" className="relative h-[238px] w-full shrink-0">
      <div className="added-gift-list absolute inset-0 overflow-hidden rounded-card bg-surface">
        <ListHeader list={list} />
        <Neighbours spread={spread} />
      </div>
      {copies
        .map((placement, position) => (
          <Copy
            key={position}
            position={position}
            placement={placement}
            className={isWrapped ? 'rounded-card' : 'rounded-[18px]'}
          >
            {picture.url === null ? (
              <WrappingPaper wrap={wrap} />
            ) : (
              <img
                src={picture.url}
                alt=""
                referrerPolicy="no-referrer"
                className="absolute inset-2 size-28 rounded-xl object-contain"
                onError={picture.onError}
              />
            )}
          </Copy>
        ))
        // The front copy is painted last
        .reverse()}
      <span
        style={{
          left: fromMiddle((isWrapped ? WRAP_BOW_LEFT : PICTURE_BOW_LEFT) - spread),
          rotate: `${String(isWrapped ? frontTurn : PICTURE_BOW_TURN_DEGREES)}deg`,
        }}
        className={cn('absolute text-brand', isWrapped ? 'top-[119px]' : 'top-[72px]')}
      >
        <TyingBow delaySeconds={GIFT_SETTLED_S} className={isWrapped ? 'size-18' : 'size-12'} />
      </span>
      {quantity > 1 ? (
        <span
          style={{ left: fromMiddle(QUANTITY_LEFT + spread) }}
          className="added-gift-quantity absolute top-[198px] flex h-8 min-w-11 rotate-[5deg] items-center justify-center rounded-lg bg-inverse px-2.5 font-mono text-base font-medium text-on-inverse shadow-[0_0_0_2px_var(--raised)]"
        >
          ×{quantity}
        </span>
      ) : null}
    </div>
  )
}

function ListHeader({ list }: Pick<AddedGiftCardProps, 'list'>): React.JSX.Element {
  const paper = getOccasionPaper(list.occasionSlug)
  return (
    <div
      className={cn('absolute inset-x-0 top-0 h-[74px]', OCCASION_PAPER_CLASS_NAMES[paper].paper)}
    >
      <div className="flex h-15 items-center gap-2.5 px-4.5">
        <OccasionIcon shape={OCCASION_SHAPE_BY_PAPER[paper]} className="size-5.5 shrink-0" />
        <span className="truncate font-display text-title leading-[26px]">{list.title}</span>
      </div>
      <PaperEdge occasionSlug={list.occasionSlug} variant={PaperEdgeVariants.BITES} />
    </div>
  )
}

function Neighbours({ spread }: { spread: number }): React.JSX.Element {
  const distance = spread === 0 ? 0 : spread + NEIGHBOUR_GAP
  const shift = NEIGHBOUR_SHIFT + distance
  const className = 'added-gift-neighbour absolute top-[92px] size-32 rounded-[18px] bg-sunken'
  return (
    <>
      <span
        style={
          {
            left: fromMiddle(NEIGHBOUR_LEFT - distance),
            '--neighbour-shift': `${String(shift)}px`,
          } as React.CSSProperties
        }
        className={className}
      />
      <span
        style={
          {
            left: fromMiddle(NEIGHBOUR_RIGHT + distance),
            '--neighbour-shift': `${String(-shift)}px`,
          } as React.CSSProperties
        }
        className={className}
      />
    </>
  )
}

interface CopyProps {
  position: number
  placement: CopyPlacement
  className: string
  children: React.ReactNode
}

// The outer element moves and the inner one holds the final place, so neither transform replaces
// the other.
function Copy({ position, placement, className, children }: CopyProps): React.JSX.Element {
  const { x, y, turnDegrees } = placement
  return (
    <span
      style={{ '--copy-position': position } as React.CSSProperties}
      className="added-gift-copy absolute top-[92px] left-[calc(50%-64px)] size-32"
    >
      <span
        style={{
          transform: `translate(${String(x)}px, ${String(y)}px) rotate(${String(turnDegrees)}deg)`,
        }}
        className={cn(
          'absolute inset-0 overflow-hidden bg-white',
          className,
          position === 0
            ? 'shadow-[0_0_0_1px_var(--sunken),0_1px_2px_rgb(28_26_51/0.1),0_12px_20px_-12px_rgb(28_26_51/0.5)]'
            : 'shadow-[0_0_0_1px_var(--sunken),0_2px_5px_-2px_rgb(28_26_51/0.22)]',
        )}
      >
        {children}
      </span>
    </span>
  )
}

function WrappingPaper({ wrap }: { wrap: GiftWrap }): React.JSX.Element {
  const patternId = useId()
  return (
    <svg
      viewBox={`0 0 ${String(WRAP_SIZE)} ${String(WRAP_SIZE)}`}
      className="absolute inset-0 size-full"
    >
      <defs>
        <GiftPaperPattern id={patternId} paper={wrap.paper} pattern={wrap.pattern} />
      </defs>
      <rect width={WRAP_SIZE} height={WRAP_SIZE} fill={`url(#${patternId})`} />
      <rect
        x={WRAP_RIBBON_OFFSET}
        width={WRAP_RIBBON_WIDTH}
        height={WRAP_SIZE}
        className="fill-gift-ribbon"
      />
      <rect
        y={WRAP_RIBBON_OFFSET}
        width={WRAP_SIZE}
        height={WRAP_RIBBON_WIDTH}
        className="fill-gift-ribbon"
      />
    </svg>
  )
}

function fromMiddle(distance: number): string {
  return `calc(50% + ${String(distance)}px)`
}
