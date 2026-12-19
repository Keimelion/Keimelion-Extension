import {
  ApiError,
  createListItemsClient,
  createListsClient,
  createOccasionTypesClient,
} from '@keimelion/sdk/client'
import { CONTRIBUTOR_ROLE_VALUES, ErrorCode, InviteStatuses } from '@keimelion/sdk/enums'
import type { ListUserRole } from '@keimelion/sdk/enums'
import { PAGINATION_MAX_LIMIT, listItemAlreadyExistsMetadataSchema } from '@keimelion/sdk/schemas'
import type {
  ListDetailParsed,
  ListsAddProductRequestParsed,
  ListsCreateRequestParsed,
  ListsListEntryParsed,
} from '@keimelion/sdk/schemas'
import { apiHttpClient } from '@/api/api-http-client'
import { readSession } from '@/auth/auth-store'
import type {
  AddedGift,
  ExistingListItem,
  GiftResult,
  ListOption,
  ListOptions,
  OccasionOption,
} from './gift-results'
import { toPhotoBlob } from './gift-photo'
import { readLastUsedListId, saveLastUsedListId } from './last-used-list'

// Background only: these calls carry the access token.

const listsClient = createListsClient(apiHttpClient)
const listItemsClient = createListItemsClient(apiHttpClient)
const occasionTypesClient = createOccasionTypesClient(apiHttpClient)

const PHOTO_FIELD = 'image'

const CONTRIBUTOR_ROLES: readonly ListUserRole[] = CONTRIBUTOR_ROLE_VALUES

// The lists the user may add to, the most recently updated first.
export function getListOptions(): Promise<GiftResult<ListOptions>> {
  return toGiftResult(async () => {
    const [entries, occasions, lastUsedListId, session] = await Promise.all([
      fetchAllLists(),
      fetchOccasions(),
      readLastUsedListId(),
      readSession(),
    ])
    const userId = session?.user.id ?? null
    const lists = entries
      .filter((entry) => canContribute(entry, userId))
      .map((entry) => ({
        ...toListSummary(entry, occasions),
        itemCount: entry.itemCount,
        isOwned: entry.owner?.id === userId,
      }))
    const isLastUsedAvailable = lists.some((list) => list.id === lastUsedListId)
    return { lists, occasions, lastUsedListId: isLastUsedAvailable ? lastUsedListId : null }
  })
}

// A new list is private until it is shared from the web app.
export function createList(input: ListsCreateRequestParsed): Promise<GiftResult<ListOption>> {
  return toGiftResult(async () => {
    const [{ list }, occasions] = await Promise.all([listsClient.create(input), fetchOccasions()])
    return { ...toListSummary(list, occasions), itemCount: 0, isOwned: true }
  })
}

export function addGift(
  listId: string,
  product: ListsAddProductRequestParsed,
  photo: string | null,
): Promise<GiftResult<AddedGift>> {
  return toGiftResult(async () => {
    const body = photo === null ? product : buildAddProductFormData(product, photo)
    const { listItem } = await listsClient.addItem(listId, body)
    await saveLastUsedListId(listId)
    return { listItemId: listItem.id }
  })
}

export function setGiftQuantity(
  listItemId: string,
  quantityDesired: number,
): Promise<GiftResult<null>> {
  return toGiftResult(async () => {
    await listItemsClient.update(listItemId, { quantityDesired })
    return null
  })
}

export function removeGift(listItemId: string): Promise<GiftResult<null>> {
  return toGiftResult(async () => {
    await listItemsClient.delete(listItemId)
    return null
  })
}

// Multipart fields are text: the API reads the others as JSON, as the web app sends them.
function buildAddProductFormData(product: ListsAddProductRequestParsed, photo: string): FormData {
  const formData = new FormData()
  Object.entries(product).forEach(([field, value]) => {
    if (value === undefined || value === null) return
    formData.set(field, typeof value === 'string' ? value : JSON.stringify(value))
  })
  formData.set(PHOTO_FIELD, toPhotoBlob(photo))
  return formData
}

async function fetchAllLists(page = 1): Promise<ListsListEntryParsed[]> {
  const { items, pagination } = await listsClient.list({
    page,
    limit: PAGINATION_MAX_LIMIT,
    sort: 'updatedAt:desc',
  })
  if (page * PAGINATION_MAX_LIMIT >= pagination.total) return items
  return [...items, ...(await fetchAllLists(page + 1))]
}

// Optional everywhere: without them, lists show the default paper and are created without one.
async function fetchOccasions(): Promise<OccasionOption[]> {
  try {
    const occasionTypes = await occasionTypesClient.list()
    return occasionTypes.map(({ id, slug, label }) => ({ id, slug, label }))
  } catch {
    return []
  }
}

function toListSummary(
  list: ListDetailParsed,
  occasions: OccasionOption[],
): Pick<ListOption, 'id' | 'title' | 'eventDate' | 'occasionSlug'> {
  return {
    id: list.id,
    title: list.title,
    eventDate: list.eventDate,
    occasionSlug: occasions.find(({ id }) => id === list.occasionTypeId)?.slug ?? null,
  }
}

// GET /lists also gives the lists shared with the user as a mere viewer, which the API refuses
// additions to.
function canContribute(entry: ListsListEntryParsed, userId: string | null): boolean {
  if (userId === null) return false
  if (entry.owner?.id === userId) return true
  return entry.collaborators.some(
    ({ user, role, status }) =>
      user?.id === userId && status === InviteStatuses.ACCEPTED && CONTRIBUTOR_ROLES.includes(role),
  )
}

async function toGiftResult<T>(request: () => Promise<T>): Promise<GiftResult<T>> {
  try {
    return { isSuccess: true, data: await request() }
  } catch (error: unknown) {
    if (!(error instanceof ApiError)) throw error
    return {
      isSuccess: false,
      failure: {
        errorCode: error.code,
        rejectedFields: error.issues.map((issue) => issue.path),
        existingItem: readExistingItem(error),
      },
    }
  }
}

function readExistingItem(error: ApiError): ExistingListItem | null {
  if (error.code !== ErrorCode.LIST_ITEM_ALREADY_EXISTS) return null
  const metadata = listItemAlreadyExistsMetadataSchema.safeParse(error.metadata)
  return metadata.success ? metadata.data : null
}
