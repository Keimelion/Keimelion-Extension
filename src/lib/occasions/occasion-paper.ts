// Copied from Keimelion-Web src/lib/occasions/occasion-paper.ts, keep in sync.
import { hashSeed } from '@/lib/hash-seed'

export const OccasionSlugs = {
  WEDDING: 'wedding',
  BIRTH: 'birth',
  FIRST_HOME: 'first-apartment',
  BIRTHDAY: 'birthday',
  OTHER: 'other',
} as const

export type OccasionSlug = (typeof OccasionSlugs)[keyof typeof OccasionSlugs]

export const OccasionPapers = {
  LILAC: 'lilac',
  ROSE: 'rose',
  SKY: 'sky',
  MUSTARD: 'mustard',
  MINT: 'mint',
} as const

export type OccasionPaper = (typeof OccasionPapers)[keyof typeof OccasionPapers]

interface OccasionPaperClassNames {
  paper: string
  gift: string
  paperFill: string
  giftFill: string
  giftStroke: string
  rule: string
  tint: string
}

export const OCCASION_PAPER_CLASS_NAMES: Readonly<Record<OccasionPaper, OccasionPaperClassNames>> =
  {
    [OccasionPapers.LILAC]: {
      paper: 'bg-paper-lilac',
      gift: 'bg-gift-lilac',
      paperFill: 'fill-paper-lilac',
      giftFill: 'fill-gift-lilac',
      giftStroke: 'stroke-gift-lilac',
      rule: 'border-gift-lilac dark:border-paper-lilac',
      tint: 'text-tint-lilac',
    },
    [OccasionPapers.ROSE]: {
      paper: 'bg-paper-rose',
      gift: 'bg-gift-rose',
      paperFill: 'fill-paper-rose',
      giftFill: 'fill-gift-rose',
      giftStroke: 'stroke-gift-rose',
      rule: 'border-gift-rose dark:border-paper-rose',
      tint: 'text-tint-rose',
    },
    [OccasionPapers.SKY]: {
      paper: 'bg-paper-sky',
      gift: 'bg-gift-sky',
      paperFill: 'fill-paper-sky',
      giftFill: 'fill-gift-sky',
      giftStroke: 'stroke-gift-sky',
      rule: 'border-gift-sky dark:border-paper-sky',
      tint: 'text-tint-sky',
    },
    [OccasionPapers.MUSTARD]: {
      paper: 'bg-paper-mustard',
      gift: 'bg-gift-mustard',
      paperFill: 'fill-paper-mustard',
      giftFill: 'fill-gift-mustard',
      giftStroke: 'stroke-gift-mustard',
      rule: 'border-gift-mustard dark:border-paper-mustard',
      tint: 'text-tint-mustard',
    },
    [OccasionPapers.MINT]: {
      paper: 'bg-paper-mint',
      gift: 'bg-gift-mint',
      paperFill: 'fill-paper-mint',
      giftFill: 'fill-gift-mint',
      giftStroke: 'stroke-gift-mint',
      rule: 'border-gift-mint dark:border-paper-mint',
      tint: 'text-tint-mint',
    },
  }

const OCCASION_PAPER_LIST: readonly OccasionPaper[] = Object.values(OccasionPapers)

const FALLBACK_OCCASION_PAPER = OccasionPapers.MINT

const OCCASION_PAPER_BY_SLUG: ReadonlyMap<string, OccasionPaper> = new Map([
  [OccasionSlugs.WEDDING, OccasionPapers.LILAC],
  [OccasionSlugs.BIRTH, OccasionPapers.ROSE],
  [OccasionSlugs.FIRST_HOME, OccasionPapers.SKY],
  [OccasionSlugs.BIRTHDAY, OccasionPapers.MUSTARD],
  [OccasionSlugs.OTHER, OccasionPapers.MINT],
])

export function getOccasionPaper(occasionSlug: string | null): OccasionPaper {
  if (occasionSlug === null) return FALLBACK_OCCASION_PAPER
  return OCCASION_PAPER_BY_SLUG.get(occasionSlug) ?? FALLBACK_OCCASION_PAPER
}

export function getPersonPaper(personId: string, backgroundPaper: OccasionPaper): OccasionPaper {
  const contrastingPapers = OCCASION_PAPER_LIST.filter((paper) => paper !== backgroundPaper)
  return contrastingPapers[hashSeed(personId) % contrastingPapers.length] ?? FALLBACK_OCCASION_PAPER
}
