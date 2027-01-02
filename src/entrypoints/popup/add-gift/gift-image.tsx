import { GiftIcon } from '@/components/icons'
import { usePicture } from '@/components/popup/use-picture'

interface GiftImageProps {
  url: string | null
}

// Decorative: the product's name is always next to it. A shop that refuses the picture outside its
// own pages leaves the gift icon.
export function GiftImage({ url }: GiftImageProps): React.JSX.Element {
  const picture = usePicture(url)
  return (
    <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-raised shadow-[inset_0_0_0_1px_var(--sunken)]">
      {picture.url === null ? (
        <GiftIcon className="size-12 text-ink" />
      ) : (
        <img
          src={picture.url}
          alt=""
          referrerPolicy="no-referrer"
          className="size-full bg-white object-contain"
          onError={picture.onError}
        />
      )}
    </div>
  )
}
