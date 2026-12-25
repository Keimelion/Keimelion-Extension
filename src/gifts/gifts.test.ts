import { beforeEach, describe, expect, it } from 'vitest'
import { ErrorCode, HttpStatus } from '@keimelion/sdk/enums'
import type { ListsListEntryInput } from '@keimelion/sdk/schemas'
import { saveSession } from '@/auth/auth-store'
import { SESSION_USER, errorResponse, jsonResponse, mockFetch } from '@/test/api-mock'
import { addGift, createList, getListOptions } from './gifts'
import { readLastUsedListId, saveLastUsedListId } from './last-used-list'

const OWNED_ID = '11111111-1111-4111-8111-111111111111'
const EDITOR_ID = '22222222-2222-4222-8222-222222222222'
const VIEWER_ID = '33333333-3333-4333-8333-333333333333'
const OCCASION_ID = '44444444-4444-4444-8444-444444444444'
const LIST_ITEM_ID = '55555555-5555-4555-8555-555555555555'
const CREATED_AT = '2026-12-01T00:00:00.000Z'

const ME = { id: SESSION_USER.id, email: SESSION_USER.email, username: 'jane', avatar: null }
const SOMEONE = { ...ME, id: '66666666-6666-4666-8666-666666666666', email: 'kim@example.com' }

function buildEntry(id: string, overrides: Partial<ListsListEntryInput>): ListsListEntryInput {
  return {
    id,
    title: id.slice(0, 1),
    slug: 'a-list',
    description: null,
    visibility: 'private',
    occasionTypeId: null,
    eventDate: null,
    personalNote: null,
    coverImage: null,
    isInspiration: false,
    language: null,
    owner: ME,
    collaborators: [],
    tags: [],
    itemCount: 2,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    ...overrides,
  }
}

function sharedWithMe(role: 'editor' | 'viewer'): Partial<ListsListEntryInput> {
  return {
    owner: SOMEONE,
    collaborators: [
      { inviteId: null, user: ME, invitedEmail: null, status: 'accepted', role, expiresAt: null },
    ],
  }
}

interface ServedLists {
  pages: ListsListEntryInput[][]
  total: number
  areOccasionsDown?: boolean
}

function serveLists({ pages, total, areOccasionsDown = false }: ServedLists): void {
  mockFetch().mockImplementation((url) => {
    const { pathname, searchParams } = new URL(url)
    if (pathname.endsWith('/occasion-types')) {
      if (areOccasionsDown) return Promise.reject(new TypeError('Failed to fetch'))
      return Promise.resolve(
        jsonResponse([{ id: OCCASION_ID, slug: 'wedding', label: 'Wedding', emoji: null }]),
      )
    }
    const page = Number(searchParams.get('page'))
    return Promise.resolve(
      jsonResponse({
        items: pages[page - 1] ?? [],
        pagination: { page, limit: 100, total, totalPages: pages.length },
      }),
    )
  })
}

describe('gifts', () => {
  beforeEach(async () => {
    await saveSession({ accessToken: 'access-1', refreshToken: 'refresh-1' }, SESSION_USER)
  })

  it('offers the lists the user owns or edits, not those they can only view', async () => {
    await saveLastUsedListId(EDITOR_ID)
    serveLists({
      pages: [
        [
          buildEntry(OWNED_ID, { occasionTypeId: OCCASION_ID }),
          buildEntry(EDITOR_ID, sharedWithMe('editor')),
          buildEntry(VIEWER_ID, sharedWithMe('viewer')),
        ],
      ],
      total: 3,
    })

    const result = await getListOptions()

    expect(result).toMatchObject({
      isSuccess: true,
      data: {
        lists: [
          { id: OWNED_ID, occasionSlug: 'wedding', isOwned: true, itemCount: 2 },
          { id: EDITOR_ID, occasionSlug: null, isOwned: false },
        ],
        lastUsedListId: EDITOR_ID,
      },
    })
    expect(result.isSuccess && result.data.lists).toHaveLength(2)
  })

  it('reads every page, without the occasions when they fail', async () => {
    await saveLastUsedListId(VIEWER_ID)
    serveLists({
      pages: [[buildEntry(OWNED_ID, {})], [buildEntry(EDITOR_ID, {})]],
      total: 101,
      areOccasionsDown: true,
    })

    const result = await getListOptions()

    expect(result).toMatchObject({
      isSuccess: true,
      data: { lists: [{ id: OWNED_ID }, { id: EDITOR_ID }], occasions: [], lastUsedListId: null },
    })
  })

  it('creates a list and gives it as the picker shows it', async () => {
    const created = buildEntry(OWNED_ID, { title: 'Kim is 40', occasionTypeId: OCCASION_ID })
    const fetchMock = mockFetch().mockImplementation((url) =>
      Promise.resolve(
        new URL(url).pathname.endsWith('/occasion-types')
          ? jsonResponse([{ id: OCCASION_ID, slug: 'wedding', label: 'Wedding', emoji: null }])
          : jsonResponse({ list: created }, HttpStatus.CREATED),
      ),
    )

    const result = await createList({ title: 'Kim is 40', occasionTypeId: OCCASION_ID })

    expect(result).toEqual({
      isSuccess: true,
      data: {
        id: OWNED_ID,
        title: 'Kim is 40',
        eventDate: null,
        itemCount: 0,
        occasionSlug: 'wedding',
        isOwned: true,
      },
    })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('gives the existing item of a product already in the list', async () => {
    const existingItem = { listItemId: LIST_ITEM_ID, quantityDesired: 1 }
    mockFetch().mockResolvedValue(
      jsonResponse(
        { code: ErrorCode.LIST_ITEM_ALREADY_EXISTS, message: 'x', metadata: existingItem },
        HttpStatus.CONFLICT,
      ),
    )

    const result = await addGift(OWNED_ID, { name: 'A lamp', currency: 'EUR' }, null)

    expect(result).toEqual({
      isSuccess: false,
      failure: {
        errorCode: ErrorCode.LIST_ITEM_ALREADY_EXISTS,
        rejectedFields: [],
        existingItem,
      },
    })
    expect(await readLastUsedListId()).toBeNull()
  })

  it('sends a photo as a multipart file, the other fields as text', async () => {
    const fetchMock = mockFetch().mockResolvedValue(
      errorResponse(ErrorCode.INVALID_IMAGE, HttpStatus.UNPROCESSABLE_ENTITY),
    )

    const result = await addGift(
      OWNED_ID,
      { name: 'A lamp', price: '89.00', currency: 'EUR', quantityDesired: 2 },
      'data:image/png;base64,AQID',
    )

    const body = fetchMock.mock.calls[0]?.[1].body
    if (!(body instanceof FormData)) throw new Error('Expected a multipart body')
    expect(Object.fromEntries([...body.keys()].map((key) => [key, body.get(key)]))).toMatchObject({
      name: 'A lamp',
      price: '89.00',
      currency: 'EUR',
      quantityDesired: '2',
    })
    const image = body.get('image')
    if (!(image instanceof Blob)) throw new Error('Expected an image file')
    expect(image.type).toBe('image/png')
    expect(image.size).toBe(3)
    expect(result).toMatchObject({ failure: { errorCode: ErrorCode.INVALID_IMAGE } })
  })
})
