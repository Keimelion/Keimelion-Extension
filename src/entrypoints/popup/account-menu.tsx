import { useState } from 'react'
import { LOCALES } from '@keimelion/sdk/enums'
import { chooseAccountLocale } from '@/account/account-locale'
import type { SessionUser } from '@/auth/auth-store'
import {
  CheckIcon,
  ChevronDownIcon,
  ExternalIcon,
  GlobeIcon,
  LampIcon,
  LineIconWeights,
  LogOutIcon,
} from '@/components/icons'
import type { LineIconProps } from '@/components/icons'
import { AvatarPhoto } from '@/components/shared/avatar-photo'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { LOCALE_NATIVE_NAMES, useLocale } from '@/lib/i18n/locale'
import { useTranslate } from '@/lib/i18n/use-translate'
import { isPageFading } from '@/lib/page-fade'
import { chooseThemeSetting, useThemeSetting } from '@/lib/theme/theme'
import { THEME_LABEL_IDS, THEME_SETTINGS } from '@/lib/theme/theme-settings'
import { cn } from '@/lib/utils'
import { WebAppPaths, buildWebAppUrl } from '@/lib/web-app'

const ITEM_CLASS_NAME =
  'min-h-11 cursor-pointer gap-2.5 rounded-xl px-2 text-sm font-bold text-ink focus:bg-sunken focus:text-ink'

const SettingKinds = {
  LANGUAGE: 'language',
  THEME: 'theme',
} as const

type SettingKind = (typeof SettingKinds)[keyof typeof SettingKinds]

interface AccountMenuProps {
  user: SessionUser
  onLogout: () => Promise<void>
}

export function AccountMenu({ user, onLogout }: AccountMenuProps): React.JSX.Element {
  const t = useTranslate()
  const name = user.username ?? user.email
  const photoUrl = user.avatar?.urls.sm ?? null
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t('account.menu', { name })}
        className="flex cursor-pointer items-center gap-2 rounded-pill outline-none focus-ring"
      >
        <UserAvatar name={name} photoUrl={photoUrl} className="size-7 text-xs" />
        <ChevronDownIcon className="size-3.5 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        collisionPadding={12}
        // A click on the menu during the fade looks like one outside: it must not close it
        onPointerDownOutside={(event) => {
          if (isPageFading()) event.preventDefault()
        }}
        className="w-[260px] rounded-2xl border-rule bg-raised px-2 py-1.5 shadow-float"
      >
        <DropdownMenuLabel className="flex items-center gap-2.5 py-2.5">
          <UserAvatar name={name} photoUrl={photoUrl} className="size-8 text-sm" />
          <span className="flex min-w-0 flex-col">
            <span className="truncate font-bold">{name}</span>
            {user.username === null ? null : (
              <span className="truncate text-xs font-normal text-muted-foreground">
                {user.email}
              </span>
            )}
          </span>
        </DropdownMenuLabel>
        <MenuSeparator />
        <DropdownMenuItem asChild className={ITEM_CLASS_NAME}>
          <a href={buildWebAppUrl(WebAppPaths.LISTS)} target="_blank" rel="noreferrer">
            <ExternalIcon />
            {t('account.open_web_app')}
            <span className="sr-only">({t('common.opens_in_new_tab')})</span>
          </a>
        </DropdownMenuItem>
        <SettingItems />
        <MenuSeparator />
        <DropdownMenuItem
          onSelect={() => void onLogout()}
          className={cn(
            ITEM_CLASS_NAME,
            'text-muted-foreground focus:bg-danger-soft focus:text-danger',
          )}
        >
          <LogOutIcon />
          {t('popup.logout')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// Choices unfold under their row: the popup is too narrow for a submenu on the side.
function SettingItems(): React.JSX.Element {
  const t = useTranslate()
  const locale = useLocale()
  const themeSetting = useThemeSetting()
  const [openSetting, setOpenSetting] = useState<SettingKind | null>(null)

  function toggle(setting: SettingKind): void {
    setOpenSetting(openSetting === setting ? null : setting)
  }

  return (
    <>
      <SettingItem
        icon={GlobeIcon}
        label={t('account.language')}
        value={LOCALE_NATIVE_NAMES[locale]}
        isOpen={openSetting === SettingKinds.LANGUAGE}
        onToggle={() => {
          toggle(SettingKinds.LANGUAGE)
        }}
        options={LOCALES.map((option) => ({
          id: option,
          label: LOCALE_NATIVE_NAMES[option],
          isSelected: option === locale,
          onSelect: () => chooseAccountLocale(option),
        }))}
      />
      <SettingItem
        icon={LampIcon}
        label={t('account.theme')}
        value={t(THEME_LABEL_IDS[themeSetting])}
        isOpen={openSetting === SettingKinds.THEME}
        onToggle={() => {
          toggle(SettingKinds.THEME)
        }}
        options={THEME_SETTINGS.map((option) => ({
          id: option,
          label: t(THEME_LABEL_IDS[option]),
          isSelected: option === themeSetting,
          onSelect: () => chooseThemeSetting(option),
        }))}
      />
    </>
  )
}

interface SettingOption {
  id: string
  label: string
  isSelected: boolean
  onSelect: () => Promise<void>
}

interface SettingItemProps {
  icon: React.ComponentType<LineIconProps>
  label: string
  value: string
  isOpen: boolean
  onToggle: () => void
  options: readonly SettingOption[]
}

function SettingItem({
  icon: Icon,
  label,
  value,
  isOpen,
  onToggle,
  options,
}: SettingItemProps): React.JSX.Element {
  return (
    <>
      <DropdownMenuItem
        aria-expanded={isOpen}
        // Not closing the menu shows the effect of a choice, and lets the user change their mind
        onSelect={(event) => {
          event.preventDefault()
          onToggle()
        }}
        className={ITEM_CLASS_NAME}
      >
        <Icon weight={LineIconWeights.REGULAR} />
        <span className="flex-1">{label}</span>{' '}
        <span className="text-small font-normal text-muted-foreground">{value}</span>
      </DropdownMenuItem>
      {isOpen ? (
        <div role="group" aria-label={label}>
          {options.map((option) => (
            <DropdownMenuItem
              key={option.id}
              role="menuitemradio"
              aria-checked={option.isSelected}
              onSelect={(event) => {
                event.preventDefault()
                void option.onSelect()
              }}
              className={cn(ITEM_CLASS_NAME, 'min-h-9 pl-9 font-normal')}
            >
              <span className="flex-1">{option.label}</span>
              {option.isSelected ? <CheckIcon className="text-brand" /> : null}
            </DropdownMenuItem>
          ))}
        </div>
      ) : null}
    </>
  )
}

function MenuSeparator(): React.JSX.Element {
  return <DropdownMenuSeparator className="mx-0 bg-sunken" />
}

interface UserAvatarProps {
  name: string
  photoUrl: string | null
  className: string
}

function UserAvatar({ name, photoUrl, className }: UserAvatarProps): React.JSX.Element {
  return (
    <Avatar className={className}>
      <AvatarPhoto src={photoUrl} />
      <AvatarFallback className="bg-paper-lilac">{name.charAt(0).toUpperCase()}</AvatarFallback>
    </Avatar>
  )
}
