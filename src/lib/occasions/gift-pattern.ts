// Copied from Keimelion-Web src/lib/occasions/gift-pattern.ts, keep in sync.
// Allowed difference: the pattern picked from a seed is left out, the popup picks one at random.
export const GiftPatterns = {
  DOTS: 'dots',
  STRIPES: 'stripes',
  GINGHAM: 'gingham',
  CONFETTI: 'confetti',
  BOWS: 'bows',
  STARS: 'stars',
} as const

export type GiftPattern = (typeof GiftPatterns)[keyof typeof GiftPatterns]
