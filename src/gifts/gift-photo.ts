import { z } from 'zod'

// The API's upload rules (UPLOADS_MAX_SIZE_BYTES, image pipeline), as the web app checks them.
export const MAX_PHOTO_BYTES = 10_000_000
export const PHOTO_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const

// Runtime messages carry JSON only: the photo travels to the background as a data URL.
const DATA_URL_PATTERN = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/
const BASE64_CHARS_PER_BYTE = 4 / 3
const DATA_URL_PREFIX_MAX_LENGTH = 32

export const photoDataUrlSchema = z
  .string()
  .max(Math.ceil(MAX_PHOTO_BYTES * BASE64_CHARS_PER_BYTE) + DATA_URL_PREFIX_MAX_LENGTH)
  .regex(DATA_URL_PATTERN)

export const PhotoProblems = {
  INVALID_TYPE: 'invalid_type',
  TOO_LARGE: 'too_large',
} as const

export type PhotoProblem = (typeof PhotoProblems)[keyof typeof PhotoProblems]

export function checkPhotoFile(file: Pick<File, 'type' | 'size'>): PhotoProblem | null {
  if (!PHOTO_MIME_TYPES.some((type) => type === file.type)) return PhotoProblems.INVALID_TYPE
  if (file.size > MAX_PHOTO_BYTES) return PhotoProblems.TOO_LARGE
  return null
}

export function readPhotoAsDataUrl(file: Blob): Promise<string | null> {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.addEventListener('load', () => {
      resolve(typeof reader.result === 'string' ? reader.result : null)
    })
    reader.addEventListener('error', () => {
      resolve(null)
    })
    reader.readAsDataURL(file)
  })
}

// The schema has checked the data URL: it always matches.
export function toPhotoBlob(dataUrl: string): Blob {
  const [, type = '', base64 = ''] = DATA_URL_PATTERN.exec(dataUrl) ?? []
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))
  return new Blob([bytes], { type })
}
