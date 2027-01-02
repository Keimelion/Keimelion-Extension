// Copied from Keimelion-Web src/lib/occasions/random-gift-wrap.ts, keep in sync.
import { GiftPatterns } from '@/lib/occasions/gift-pattern'
import type { GiftPattern } from '@/lib/occasions/gift-pattern'
import { OccasionPapers } from '@/lib/occasions/occasion-paper'
import type { OccasionPaper } from '@/lib/occasions/occasion-paper'

export interface GiftWrap {
  paper: OccasionPaper
  pattern: GiftPattern
}

const GIFT_PAPER_CHOICES: readonly OccasionPaper[] = Object.values(OccasionPapers)
const GIFT_PATTERN_CHOICES: readonly GiftPattern[] = Object.values(GiftPatterns)

function pickAtRandom<Choice>(choices: readonly Choice[], fallback: Choice): Choice {
  return choices[Math.floor(Math.random() * choices.length)] ?? fallback
}

export function pickRandomGiftWrap(fallback: GiftWrap): GiftWrap {
  return {
    paper: pickAtRandom(GIFT_PAPER_CHOICES, fallback.paper),
    pattern: pickAtRandom(GIFT_PATTERN_CHOICES, fallback.pattern),
  }
}
