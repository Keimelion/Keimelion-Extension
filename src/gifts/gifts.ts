import {
  ApiError,
  createListItemsClient,
  createListsClient,
  createOccasionTypesClient,
} from '@keimelion/sdk/client'
import { CONTRIBUTOR_ROLE_VALUES, ErrorCode, InviteStatuses } from '@keimelion/sdk/enums'
import type { ListUserRole } from '@keimelion/sdk/enums'
import { PAGINATION_MAX_LIMIT, listItemAlreadyExistsMetadataSchema } from '@keimelion/sdk/schemas'
import type { ListsAddProductRequestParsed, ListsListEntryParsed } from '@keimelion/sdk/schemas'
import { apiHttpClient } from '@/api/api-http-client'
import { readSession } from '@/auth/auth-store'
import type { AddedGift, ExistingListItem, GiftResult, ListOptions } from './gift-results'
import { readLastUsedListId, saveLastUsedListId } from './last-used-list'

// Background only: these calls carry the access token.

const listsClient = createListsClient(apiHttpClient)
const listItemsClient = createListItemsClient(apiHttpClient)
const occasionTypesClient = createOccasionTypesClient(apiHttpClient)

const CONTRIBUTOR_ROLES: readonly ListUserRole[] = CONTRIBUTOR_ROLE_VALUES

// The lists the user may add to, the most recently updated first.
export function getListOptions(): Promise<GiftResult<ListOptions>> {
  return toGiftResult(async () => {
    const [entries, slugByOccasionId, lastUsedListId, session] = await Promise.all([
      fetchAllLists(),
      fetchOccasionSlugs(),
      readLastUsedListId(),
      readSession(),
    ])
    const userId = session?.user.id ?? null
    const lists = entries
      .filter((entry) => canContribute(entry, userId))
      .map((entry) => ({
        id: entry.id,
        title: entry.title,
        eventDate: entry.eventDate,
        itemCount: entry.itemCount,
        occasionSlug: slugByOccasionId.get(entry.occasionTypeId ?? '') ?? null,
        isOwned: entry.owner?.id === userId,
      }))
    const isLastUsedAvailable = lists.some((list) => list.id === lastUsedListId)
    return { lists, lastUsedListId: isLastUsedAvailable ? lastUsedListId : null }
  })
}

export function addGift(
  listId: string,
  product: ListsAddProductRequestParsed,
): Promise<GiftResult<AddedGift>> {
  return toGiftResult(async () => {
    const { listItem } = await listsClient.addItem(listId, product)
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

async function fetchAllLists(page = 1): Promise<ListsListEntryParsed[]> {
  const { items, pagination } = await listsClient.list({
    page,
    limit: PAGINATION_MAX_LIMIT,
    sort: 'updatedAt:desc',
  })
  if (page * PAGINATION_MAX_LIMIT >= pagination.total) return items
  return [...items, ...(await fetchAllLists(page + 1))]
}

// Only decorates the picker: without it, lists show the default paper.
async function fetchOccasionSlugs(): Promise<ReadonlyMap<string, string>> {
  try {
    const occasionTypes = await occasionTypesClient.list()
    return new Map(occasionTypes.map(({ id, slug }) => [id, slug]))
  } catch {
    return new Map()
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
