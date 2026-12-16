// Copied from Keimelion-Web src/lib/hash-seed.ts, keep in sync.
const HASH_MULTIPLIER = 31

export function hashSeed(seed: string): number {
  return Array.from(seed).reduce(
    (total, character) => (total * HASH_MULTIPLIER + (character.codePointAt(0) ?? 0)) >>> 0,
    0,
  )
}
