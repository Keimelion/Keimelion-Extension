import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { ClientErrorCode } from '@keimelion/sdk/client'
import { ErrorCode } from '@keimelion/sdk/enums'
import {
  requestAddGift,
  requestCreateList,
  requestLists,
  requestRemoveGift,
  requestSetQuantity,
} from '@/gifts/gift-messages'
import type { GiftFailure, GiftResult, ListOption, OccasionOption } from '@/gifts/gift-results'
import { readActiveTabProduct } from '@/product/read-active-tab'
import type { ProductDraft } from '@/product/product-draft'
import { renderWithIntl } from '@/test/test-utils'
import { AddGiftScreen } from './add-gift-screen'

vi.mock('@/gifts/gift-messages', () => ({
  requestLists: vi.fn(),
  requestAddGift: vi.fn(),
  requestCreateList: vi.fn(),
  requestSetQuantity: vi.fn(),
  requestRemoveGift: vi.fn(),
}))

vi.mock('@/product/read-active-tab', () => ({ readActiveTabProduct: vi.fn() }))

const LIST_ITEM_ID = '55555555-5555-4555-8555-555555555555'

const WEDDING: ListOption = {
  id: '11111111-1111-4111-8111-111111111111',
  title: 'Léa & Axel',
  eventDate: '2027-06-14',
  itemCount: 18,
  occasionSlug: 'wedding',
  isOwned: true,
}

const BIRTH: ListOption = {
  id: '22222222-2222-4222-8222-222222222222',
  title: 'Fête de Nour',
  eventDate: null,
  itemCount: 1,
  occasionSlug: 'birth',
  isOwned: false,
}

const NEW_LIST: ListOption = {
  id: '33333333-3333-4333-8333-333333333333',
  title: 'Kim is 40',
  eventDate: '2027-03-03',
  itemCount: 0,
  occasionSlug: 'birthday',
  isOwned: true,
}

const BIRTHDAY: OccasionOption = {
  id: '44444444-4444-4444-8444-444444444444',
  slug: 'birthday',
  label: 'Birthday',
}

const RETIREMENT: OccasionOption = {
  id: '66666666-6666-4666-8666-666666666666',
  slug: 'retirement',
  label: 'Retirement',
}

const LAMP: ProductDraft = {
  name: 'Arc table lamp',
  imageUrl: null,
  price: '89.00',
  currency: 'EUR',
  gtin: null,
  sourceUrl: 'https://www.shop.example.com/p/1',
}

const onSessionLost = vi.fn<() => Promise<void>>()

function refuse(failure: Partial<GiftFailure>): GiftResult<never> {
  return {
    isSuccess: false,
    failure: {
      errorCode: ErrorCode.INTERNAL_ERROR,
      rejectedFields: [],
      existingItem: null,
      ...failure,
    },
  }
}

function serveLists(lists: ListOption[], lastUsedListId: string | null = null): void {
  vi.mocked(requestLists).mockResolvedValue({
    isSuccess: true,
    data: { lists, occasions: [BIRTHDAY, RETIREMENT], lastUsedListId },
  })
}

function renderScreen(): void {
  renderWithIntl(<AddGiftScreen onSessionLost={onSessionLost} />)
}

async function clickButton(name: string | RegExp): Promise<void> {
  await userEvent.click(await screen.findByRole('button', { name }))
}

describe('AddGiftScreen', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    onSessionLost.mockResolvedValue()
    vi.mocked(readActiveTabProduct).mockResolvedValue(LAMP)
    vi.mocked(requestAddGift).mockResolvedValue({
      isSuccess: true,
      data: { listItemId: LIST_ITEM_ID },
    })
    serveLists([WEDDING, BIRTH])
  })

  it('previews the product and adds it to the last used list', async () => {
    serveLists([WEDDING, BIRTH], BIRTH.id)
    renderScreen()

    expect(await screen.findByRole('heading', { name: 'Arc table lamp' })).toBeInTheDocument()
    expect(screen.getByText('€89.00')).toBeInTheDocument()
    expect(screen.getByText('shop.example.com')).toBeInTheDocument()
    expect(screen.getByText('no date · 1 gift · shared with you · last used')).toBeInTheDocument()
    await clickButton('Add to Fête de Nour')

    expect(requestAddGift).toHaveBeenCalledWith(
      BIRTH.id,
      {
        name: 'Arc table lamp',
        price: '89.00',
        currency: 'EUR',
        sourceUrl: LAMP.sourceUrl,
        quantityDesired: 1,
      },
      null,
    )
    expect(await screen.findByText('on the list!')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Open the list/ })).toHaveAttribute(
      'href',
      `https://app.test/lists/${BIRTH.id}`,
    )
  })

  it('finds a list without its accents and picks it', async () => {
    renderScreen()

    await clickButton(/Léa & Axel.*June 14, 2027 · 18 gifts/)
    await userEvent.type(screen.getByRole('searchbox'), 'fete')
    expect(screen.getAllByRole('listitem')).toHaveLength(1)
    await clickButton(/^Fête de Nour/)

    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add to Fête de Nour' })).toBeInTheDocument()
  })

  it('sends the edits, the note and the quantity', async () => {
    renderScreen()

    await clickButton('Edit')
    const price = screen.getByLabelText('Price')
    await userEvent.clear(price)
    await userEvent.type(price, '75,50')
    await userEvent.type(screen.getByLabelText('A note for your guests'), 'for the lounge')
    await clickButton('Increase')
    await clickButton('Add to Léa & Axel')

    expect(requestAddGift).toHaveBeenCalledWith(
      WEDDING.id,
      expect.objectContaining({
        price: '75.50',
        creatorNote: 'for the lounge',
        quantityDesired: 2,
      }),
      null,
    )
  })

  it('undoes the addition and comes back to the product', async () => {
    vi.mocked(requestRemoveGift).mockResolvedValue({ isSuccess: true, data: null })
    renderScreen()

    await clickButton('Add to Léa & Axel')
    await clickButton('Undo')

    expect(requestRemoveGift).toHaveBeenCalledWith(LIST_ITEM_ID)
    expect(await screen.findByRole('button', { name: 'Add to Léa & Axel' })).toBeInTheDocument()
  })

  it('says when the undo failed', async () => {
    vi.mocked(requestRemoveGift).mockResolvedValue(refuse({}))
    renderScreen()

    await clickButton('Add to Léa & Axel')
    await clickButton('Undo')

    expect(await screen.findByRole('alert')).toHaveTextContent('It could not be undone.')
    expect(screen.getByRole('button', { name: 'Undo' })).toBeEnabled()
  })

  describe('once added', () => {
    const PICTURE_URL = 'https://cdn.example.com/lamp.jpg'

    function pictures(): HTMLImageElement[] {
      return [...document.querySelectorAll('img')]
    }

    it('shows the picture on the card of the list, and announces the list', async () => {
      vi.mocked(readActiveTabProduct).mockResolvedValue({ ...LAMP, imageUrl: PICTURE_URL })
      renderScreen()
      await clickButton('Add to Léa & Axel')

      expect(await screen.findByRole('status')).toHaveTextContent('added to Léa & Axel')
      expect(pictures().map(({ src }) => src)).toEqual([PICTURE_URL])
      expect(screen.getByText('Léa & Axel')).toBeInTheDocument()
      expect(screen.queryByText('×1')).not.toBeInTheDocument()
    })

    it('shows one picture per copy', async () => {
      vi.mocked(readActiveTabProduct).mockResolvedValue({ ...LAMP, imageUrl: PICTURE_URL })
      renderScreen()
      await clickButton('Increase')
      await clickButton('Increase')
      await clickButton('Add to Léa & Axel')

      expect(await screen.findByText('×3')).toBeInTheDocument()
      expect(pictures()).toHaveLength(3)
    })

    it('wraps a gift whose picture cannot be loaded', async () => {
      vi.mocked(readActiveTabProduct).mockResolvedValue({ ...LAMP, imageUrl: PICTURE_URL })
      renderScreen()
      await clickButton('Add to Léa & Axel')
      await screen.findByText('on the list!')
      for (const picture of pictures()) fireEvent.error(picture)

      expect(pictures()).toHaveLength(0)
      expect(document.querySelectorAll('svg > rect.fill-gift-ribbon')).toHaveLength(2)
    })
  })

  describe('when the product is already in the list', () => {
    beforeEach(() => {
      vi.mocked(requestAddGift).mockResolvedValue(
        refuse({
          errorCode: ErrorCode.LIST_ITEM_ALREADY_EXISTS,
          existingItem: { listItemId: LIST_ITEM_ID, quantityDesired: 3 },
        }),
      )
      vi.mocked(requestSetQuantity).mockResolvedValue({ isSuccess: true, data: null })
    })

    it('raises its quantity, and the undo restores it without removing the gift', async () => {
      renderScreen()

      await clickButton('Add to Léa & Axel')
      expect(await screen.findByText('Already in Léa & Axel.')).toBeInTheDocument()
      await clickButton('Raise the quantity to 4')
      expect(requestSetQuantity).toHaveBeenLastCalledWith(LIST_ITEM_ID, 4)

      expect(await screen.findByRole('status')).toHaveTextContent(
        'one more!Arc table lampnow 4 wanted in Léa & Axel',
      )
      expect(screen.getByText('×4')).toBeInTheDocument()

      await clickButton('Back to 3')
      expect(requestSetQuantity).toHaveBeenLastCalledWith(LIST_ITEM_ID, 3)
      expect(requestRemoveGift).not.toHaveBeenCalled()
    })

    it('says how many were added when it is more than one', async () => {
      renderScreen()

      await clickButton('Increase')
      await clickButton('Add to Léa & Axel')
      await clickButton('Raise the quantity to 5')

      expect(await screen.findByText('2 more!')).toBeInTheDocument()
    })

    it('forgets it once another list is chosen', async () => {
      renderScreen()

      await clickButton('Add to Léa & Axel')
      await clickButton('Choose another list')
      await clickButton(/^Fête de Nour/)

      expect(screen.getByRole('button', { name: 'Add to Fête de Nour' })).toBeInTheDocument()
      expect(screen.queryByText('Already in Léa & Axel.')).not.toBeInTheDocument()
    })
  })

  it('opens the form on a page without a price', async () => {
    vi.mocked(readActiveTabProduct).mockResolvedValue({ ...LAMP, name: null, price: null })
    renderScreen()

    expect(await screen.findByText('fill in what is missing')).toBeInTheDocument()
    await clickButton('Add to Léa & Axel')

    expect(screen.getByLabelText(/^Name/)).toHaveAccessibleDescription('Give the gift a name')
    expect(requestAddGift).not.toHaveBeenCalled()
  })

  it('offers to add by hand where there is no page to read', async () => {
    vi.mocked(readActiveTabProduct).mockResolvedValue(null)
    renderScreen()

    expect(
      await screen.findByRole('heading', { name: 'This is not a product page' }),
    ).toBeInTheDocument()
    await clickButton('Add by hand')
    await userEvent.type(screen.getByLabelText(/^Name/), 'A lamp')
    await clickButton('Add to Léa & Axel')

    expect(requestAddGift).toHaveBeenCalledWith(
      WEDDING.id,
      expect.objectContaining({ name: 'A lamp' }),
      null,
    )
  })

  describe('creating a list', () => {
    beforeEach(() => {
      vi.mocked(requestCreateList).mockResolvedValue({ isSuccess: true, data: NEW_LIST })
    })

    async function openNewList(): Promise<void> {
      await clickButton(/Léa & Axel.*18 gifts/)
      await clickButton('New list')
    }

    it('creates it from the picker and adds the edited gift to it', async () => {
      renderScreen()
      await userEvent.type(await screen.findByLabelText('A note for your guests'), 'for the lounge')
      await openNewList()

      await userEvent.type(screen.getByLabelText(/^List name/), ' Kim is 40 ')
      expect(screen.getByRole('radio', { name: 'Retirement' })).toBeInTheDocument()
      await userEvent.click(screen.getByRole('radio', { name: 'Birthday' }))
      fireEvent.change(screen.getByLabelText(/^Date/), { target: { value: '2027-03-03' } })
      await clickButton('Create and add the gift')

      expect(requestCreateList).toHaveBeenCalledWith({
        title: 'Kim is 40',
        occasionTypeId: BIRTHDAY.id,
        eventDate: '2027-03-03',
      })
      expect(requestAddGift).toHaveBeenCalledWith(
        NEW_LIST.id,
        expect.objectContaining({ name: 'Arc table lamp', creatorNote: 'for the lounge' }),
        null,
      )
      expect(await screen.findByText('on the list!')).toBeInTheDocument()
    })

    it('keeps and selects the list when the gift could not be added', async () => {
      vi.mocked(requestAddGift).mockResolvedValueOnce(
        refuse({ errorCode: ClientErrorCode.NETWORK_ERROR }),
      )
      renderScreen()
      await openNewList()
      await userEvent.type(screen.getByLabelText(/^List name/), 'Kim is 40')
      await clickButton('Create and add the gift')

      expect(await screen.findByRole('alert')).toHaveTextContent('No connection.')
      expect(screen.getByRole('button', { name: /Kim is 40/ })).toBeInTheDocument()
      await clickButton('Try again')

      expect(requestCreateList).toHaveBeenCalledOnce()
      expect(requestAddGift).toHaveBeenLastCalledWith(NEW_LIST.id, expect.anything(), null)
      expect(await screen.findByText('on the list!')).toBeInTheDocument()
    })

    it('goes back to the gift with its edits', async () => {
      renderScreen()
      await userEvent.type(await screen.findByLabelText('A note for your guests'), 'for the lounge')
      await openNewList()
      await clickButton('Back to the gift')

      expect(screen.getByLabelText('A note for your guests')).toHaveValue('for the lounge')
      expect(requestCreateList).not.toHaveBeenCalled()
    })

    it('asks for a name, and shows the fields the API rejected', async () => {
      vi.mocked(requestCreateList).mockResolvedValue(
        refuse({
          errorCode: ErrorCode.UNPROCESSABLE_ENTITY,
          rejectedFields: ['occasionTypeId', 'eventDate'],
        }),
      )
      renderScreen()
      await openNewList()

      await clickButton('Create and add the gift')
      expect(screen.getByLabelText(/^List name/)).toHaveAccessibleDescription(
        'Give the list a name',
      )
      expect(requestCreateList).not.toHaveBeenCalled()

      await userEvent.type(screen.getByLabelText(/^List name/), 'Kim is 40')
      await clickButton('Create and add the gift')
      expect(await screen.findByRole('group', { name: 'Occasion' })).toHaveAccessibleDescription(
        'This occasion is no longer available, pick another one',
      )
      expect(screen.getByLabelText(/^Date/)).toHaveAttribute('aria-invalid', 'true')
      expect(requestAddGift).not.toHaveBeenCalled()
    })

    it('keeps what was typed when the list could not be created', async () => {
      vi.mocked(requestCreateList).mockResolvedValue(
        refuse({ errorCode: ClientErrorCode.NETWORK_ERROR }),
      )
      renderScreen()
      await openNewList()
      await userEvent.type(screen.getByLabelText(/^List name/), 'Kim is 40')
      await clickButton('Create and add the gift')

      expect(await screen.findByRole('alert')).toHaveTextContent('No connection.')
      expect(screen.getByLabelText(/^List name/)).toHaveValue('Kim is 40')
    })

    it('creates the first list with the product of the page', async () => {
      serveLists([])
      renderScreen()

      await clickButton('Create my first list')
      await userEvent.type(screen.getByLabelText(/^List name/), 'Kim is 40')
      await clickButton('Create and add the gift')

      expect(requestAddGift).toHaveBeenCalledWith(NEW_LIST.id, expect.anything(), null)
      expect(await screen.findByText('on the list!')).toBeInTheDocument()
    })

    it('creates the first list alone when the product is still to be checked', async () => {
      serveLists([])
      vi.mocked(readActiveTabProduct).mockResolvedValue({ ...LAMP, price: null })
      renderScreen()

      await clickButton('Create my first list')
      await userEvent.type(screen.getByLabelText(/^List name/), 'Kim is 40')
      await clickButton('Create the list')

      expect(await screen.findByText('fill in what is missing')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Add to Kim is 40' })).toBeInTheDocument()
      expect(requestAddGift).not.toHaveBeenCalled()
    })
  })

  describe('photo', () => {
    const PNG = new File([new Uint8Array([1, 2, 3])], 'lamp.png', { type: 'image/png' })

    async function openUnreadPage(): Promise<void> {
      vi.mocked(readActiveTabProduct).mockResolvedValue({ ...LAMP, price: null })
      renderScreen()
      await screen.findByRole('button', { name: 'Add a photo' })
    }

    function photoInput(): HTMLInputElement {
      const input = document.querySelector('input[type=file]')
      if (!(input instanceof HTMLInputElement)) throw new Error('No file input')
      return input
    }

    it('sends the photo picked when the page gave none, and lets it be removed', async () => {
      await openUnreadPage()

      await userEvent.upload(photoInput(), PNG)
      expect(await screen.findByRole('button', { name: 'Remove the image' })).toBeInTheDocument()
      await clickButton('Add to Léa & Axel')

      const [listId, product, photo] = vi.mocked(requestAddGift).mock.calls[0] ?? []
      expect(listId).toBe(WEDDING.id)
      expect(product?.imageUrl).toBeUndefined()
      expect(photo).toBe('data:image/png;base64,AQID')
    })

    it('takes a photo dropped on the tile', async () => {
      await openUnreadPage()

      fireEvent.drop(screen.getByRole('button', { name: 'Add a photo' }), {
        dataTransfer: { files: [PNG] },
      })

      expect(await screen.findByRole('button', { name: 'Remove the image' })).toBeInTheDocument()
    })

    it.each([
      [new File(['gif'], 'lamp.gif', { type: 'image/gif' }), 'Use a JPG, PNG or WebP photo.'],
      [
        new File([new Uint8Array(10_000_001)], 'lamp.jpg', { type: 'image/jpeg' }),
        'This photo is over 10 MB. Pick a lighter one.',
      ],
    ])('refuses %s before sending it', async (file, message) => {
      await openUnreadPage()

      await userEvent.upload(photoInput(), file, { applyAccept: false })

      expect(screen.getByRole('button', { name: 'Add a photo' })).toHaveAccessibleDescription(
        message,
      )
    })

    it('shows under the tile a photo the API refused', async () => {
      vi.mocked(requestAddGift).mockResolvedValue(refuse({ errorCode: ErrorCode.INVALID_IMAGE }))
      await openUnreadPage()
      await userEvent.upload(photoInput(), PNG)

      await clickButton('Add to Léa & Axel')

      expect(
        await screen.findByRole('button', { name: 'Add a photo' }),
      ).toHaveAccessibleDescription("This photo can't be read. Try another one.")
    })
  })

  it('shows the fields the API rejected', async () => {
    vi.mocked(requestAddGift).mockResolvedValue(
      refuse({ errorCode: ErrorCode.UNPROCESSABLE_ENTITY, rejectedFields: ['sourceUrl'] }),
    )
    renderScreen()

    await clickButton('Add to Léa & Axel')

    expect(await screen.findByLabelText('Shop link')).toHaveAttribute('aria-invalid', 'true')
  })

  it('drops a list the user can no longer edit and offers another', async () => {
    vi.mocked(requestAddGift).mockResolvedValue(refuse({ errorCode: ErrorCode.FORBIDDEN }))
    renderScreen()

    await clickButton('Add to Léa & Axel')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You can no longer edit “Léa & Axel”.',
    )
    expect(screen.getByRole('button', { name: 'Add to Fête de Nour' })).toBeInTheDocument()
  })

  it('keeps the edits and retries after a network failure', async () => {
    vi.mocked(requestAddGift).mockResolvedValueOnce(
      refuse({ errorCode: ClientErrorCode.NETWORK_ERROR }),
    )
    renderScreen()

    await userEvent.type(await screen.findByLabelText('A note for your guests'), 'for the lounge')
    await clickButton('Add to Léa & Axel')
    expect(await screen.findByRole('alert')).toHaveTextContent('No connection.')
    await clickButton('Try again')

    expect(requestAddGift).toHaveBeenLastCalledWith(
      WEDDING.id,
      expect.objectContaining({ creatorNote: 'for the lounge' }),
      null,
    )
    expect(await screen.findByText('on the list!')).toBeInTheDocument()
  })

  it('retries loading the lists', async () => {
    vi.mocked(requestLists).mockResolvedValueOnce(
      refuse({ errorCode: ClientErrorCode.NETWORK_ERROR }),
    )
    renderScreen()

    await clickButton('Try again')

    expect(await screen.findByRole('button', { name: 'Add to Léa & Axel' })).toBeInTheDocument()
  })

  it('hands over a lost session, when loading the lists or adding', async () => {
    vi.mocked(requestAddGift).mockResolvedValue(refuse({ errorCode: ErrorCode.UNAUTHORIZED }))
    renderScreen()
    await clickButton('Add to Léa & Axel')
    expect(onSessionLost).toHaveBeenCalledOnce()

    vi.mocked(requestLists).mockResolvedValue(refuse({ errorCode: ErrorCode.UNAUTHORIZED }))
    renderScreen()
    await vi.waitFor(() => {
      expect(onSessionLost).toHaveBeenCalledTimes(2)
    })
  })
})
