import { describe, expect, it } from 'vitest'
import { MAX_PHOTO_BYTES, checkPhotoFile, photoDataUrlSchema, toPhotoBlob } from './gift-photo'

describe('gift photo', () => {
  it.each([
    [{ type: 'image/png', size: 1000 }, null],
    [{ type: 'image/gif', size: 1000 }, 'invalid_type'],
    [{ type: 'image/webp', size: MAX_PHOTO_BYTES + 1 }, 'too_large'],
  ])('checks %o against the API rules', (file, problem) => {
    expect(checkPhotoFile(file)).toBe(problem)
  })

  it('accepts the data URL of an image only', () => {
    expect(photoDataUrlSchema.safeParse('data:image/png;base64,iVBORw0K').success).toBe(true)
    expect(photoDataUrlSchema.safeParse('data:text/html;base64,PGI+').success).toBe(false)
    expect(photoDataUrlSchema.safeParse('https://shop.example.com/a.png').success).toBe(false)
  })

  it('turns the data URL back into the file bytes', async () => {
    const blob = toPhotoBlob('data:image/png;base64,AQID')

    expect(blob.type).toBe('image/png')
    expect([...new Uint8Array(await blob.arrayBuffer())]).toEqual([1, 2, 3])
  })
})
