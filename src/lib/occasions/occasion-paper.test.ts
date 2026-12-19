// Copied from Keimelion-Web src/lib/occasions/occasion-paper.test.ts, keep in sync.
import { describe, expect, it } from 'vitest'
import { getOccasionPaper, getPersonPaper, OccasionPapers } from './occasion-paper'

describe('getOccasionPaper', () => {
  it.each([
    ['wedding', OccasionPapers.LILAC],
    ['birth', OccasionPapers.ROSE],
    ['first-apartment', OccasionPapers.SKY],
    ['birthday', OccasionPapers.MUSTARD],
    ['other', OccasionPapers.MINT],
  ])('maps the %s occasion to the %s paper', (occasionSlug, expectedPaper) => {
    expect(getOccasionPaper(occasionSlug)).toBe(expectedPaper)
  })

  it('falls back to the other paper for an unknown occasion', () => {
    expect(getOccasionPaper('graduation')).toBe(OccasionPapers.MINT)
  })

  it('falls back to the other paper when the list has no occasion', () => {
    expect(getOccasionPaper(null)).toBe(OccasionPapers.MINT)
  })

  it('does not resolve object prototype keys as occasions', () => {
    expect(getOccasionPaper('constructor')).toBe(OccasionPapers.MINT)
  })
})

describe('getPersonPaper', () => {
  it('gives the same person the same paper every time', () => {
    expect(getPersonPaper('lea', OccasionPapers.LILAC)).toBe(
      getPersonPaper('lea', OccasionPapers.LILAC),
    )
  })

  it('never gives a person the paper they sit on', () => {
    Object.values(OccasionPapers).forEach((backgroundPaper) => {
      ;['lea', 'axel', 'sam', 'karim', 'ines', 'jo'].forEach((personId) => {
        expect(getPersonPaper(personId, backgroundPaper)).not.toBe(backgroundPaper)
      })
    })
  })

  it('spreads people over the occasion papers', () => {
    const papers = new Set(
      ['lea', 'axel', 'sam', 'karim', 'ines', 'jo'].map((personId) =>
        getPersonPaper(personId, OccasionPapers.LILAC),
      ),
    )
    expect(papers.size).toBeGreaterThan(1)
    papers.forEach((paper) => {
      expect(Object.values(OccasionPapers)).toContain(paper)
    })
  })
})
