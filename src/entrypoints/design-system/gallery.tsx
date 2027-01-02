import { useState } from 'react'
import * as Icons from '@/components/icons'
import type { LineIconProps } from '@/components/icons'
import { COMPACT_FIELD_CLASS_NAME, COMPACT_LABEL_CLASS_NAME } from '@/components/popup/field-sizes'
import { AddedGiftCard } from '@/components/popup/added-gift-card'
import { GIFT_TIED_S } from '@/components/popup/added-gift-timing'
import { GiftTile } from '@/components/popup/gift-tile'
import { PopupAlert } from '@/components/popup/popup-alert'
import { PopupShell } from '@/components/popup/popup-shell'
import { BowLogo, BowLogoTones } from '@/components/shared/bow-logo'
import { Callout, CalloutTones } from '@/components/shared/callout'
import { Chip } from '@/components/shared/chip'
import { Confetti } from '@/components/shared/confetti'
import { PasswordInput } from '@/components/shared/password-input'
import { Stepper } from '@/components/shared/stepper'
import { Tag, TagTones } from '@/components/shared/tag'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { LoginForm } from '../popup/login-form'
import { SignupForm } from '../popup/signup-form'

// Developer reference, not shipped: texts stay in English and out of the locale files.
const THEMES = [
  { name: 'Light', className: '' },
  { name: 'Dark', className: 'dark' },
] as const

const LINE_ICONS: readonly (readonly [string, React.ComponentType<LineIconProps>])[] = [
  ['Check', Icons.CheckIcon],
  ['ChevronDown', Icons.ChevronDownIcon],
  ['ChevronRight', Icons.ChevronRightIcon],
  ['Close', Icons.CloseIcon],
  ['Edit', Icons.EditIcon],
  ['External', Icons.ExternalIcon],
  ['Eye', Icons.EyeIcon],
  ['Gift', Icons.GiftIcon],
  ['Globe', Icons.GlobeIcon],
  ['List', Icons.ListIcon],
  ['Lock', Icons.LockIcon],
  ['Mail', Icons.MailIcon],
  ['Minus', Icons.MinusIcon],
  ['Plus', Icons.PlusIcon],
  ['Search', Icons.SearchIcon],
  ['User', Icons.UserIcon],
]

const PICTURE_URL = '/icon/128.png'

const ADDED_GIFTS: readonly React.ComponentProps<typeof AddedGiftCard>[] = [
  {
    list: { title: 'Mariage de Léa & Axel', occasionSlug: 'wedding' },
    imageUrl: PICTURE_URL,
    quantity: 1,
  },
  { list: { title: 'Bébé Nour', occasionSlug: 'birth' }, imageUrl: null, quantity: 1 },
  {
    list: { title: 'Notre premier appart', occasionSlug: 'first-apartment' },
    imageUrl: PICTURE_URL,
    quantity: 2,
  },
  { list: { title: 'Les 40 ans de Kim', occasionSlug: 'birthday' }, imageUrl: null, quantity: 3 },
  {
    list: { title: 'Une liste au nom bien trop long pour la carte', occasionSlug: null },
    imageUrl: PICTURE_URL,
    quantity: 10,
  },
]

export function Gallery(): React.JSX.Element {
  return (
    <div className="grid min-h-screen grid-cols-2">
      {THEMES.map((theme) => (
        <div key={theme.name} className={cn(theme.className, 'bg-surface text-ink')}>
          <div className="flex flex-col gap-8 p-8">
            <h1 className="text-display-m">{theme.name}</h1>
            <ThemePanel />
          </div>
        </div>
      ))}
    </div>
  )
}

function ThemePanel(): React.JSX.Element {
  return (
    <>
      <Section title="Popup">
        <Row>
          <div className="w-fit shadow-float">
            <PopupShell headerAction={<InitialAvatar />}>
              <LoginForm
                onLogin={() => Promise.resolve('UNAUTHORIZED')}
                onShowSignup={doNothing}
                defaultEmail=""
                isSessionExpired={false}
              />
            </PopupShell>
          </div>
          <div className="w-fit shadow-float">
            <PopupShell headerAction={null}>
              <LoginForm
                onLogin={() => Promise.resolve('UNAUTHORIZED')}
                onShowSignup={doNothing}
                defaultEmail="jane@example.com"
                isSessionExpired
              />
            </PopupShell>
          </div>
          <div className="w-fit shadow-float">
            <PopupShell headerAction={null}>
              <SignupForm
                onRegister={() =>
                  Promise.resolve({ isSuccess: false, errorCode: 'CONFLICT', rejectedFields: [] })
                }
                onShowLogin={doNothing}
              />
            </PopupShell>
          </div>
        </Row>
      </Section>
      <Section title="Added gift">
        <Row>
          {ADDED_GIFTS.map((addedGift) => (
            <div key={addedGift.list.title} className="relative w-[368px]">
              <AddedGiftCard {...addedGift} />
              <Confetti startDelaySeconds={GIFT_TIED_S} />
            </div>
          ))}
        </Row>
      </Section>
      <Section title="Text">
        <p className="font-hand text-[22px] leading-[22px] font-semibold text-hand">
          un clic, et c&apos;est dans la liste
        </p>
        <h2 className="text-display-m">Display M</h2>
        <h2 className="text-title">Title</h2>
        <p className="text-body">Body: Lampe à poser Arc, laiton</p>
        <p className="text-small text-muted-foreground">Small: 14 juin 2027 · 18 cadeaux</p>
        <p className="font-mono text-label uppercase">Label · 89,00 €</p>
      </Section>
      <Section title="Buttons">
        <Row>
          <Button>Primary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="light">Light</Button>
          <Button variant="danger">Danger</Button>
        </Row>
        <Row>
          <Button size="sm">Small</Button>
          <Button size="sm" variant="ghost">
            Small ghost
          </Button>
          <Button disabled>Disabled</Button>
          <Button isLoading>Loading</Button>
        </Row>
      </Section>
      <Section title="Fields">
        <Field label="Default (web)">
          <Input id="default" placeholder="lea@exemple.fr" />
        </Field>
        <Field label="Compact (popup)">
          <Input id="compact" placeholder="lea@exemple.fr" className={COMPACT_FIELD_CLASS_NAME} />
        </Field>
        <Field label="Password, invalid">
          <PasswordInput
            id="password"
            defaultValue="secret-password"
            aria-invalid
            className={COMPACT_FIELD_CLASS_NAME}
          />
        </Field>
      </Section>
      <Section title="Alerts">
        <PopupAlert title="Pas de connexion.">
          Rien n&apos;a été ajouté. Vos modifications sont gardées.
        </PopupAlert>
        <PopupAlert icon={Icons.LockIcon} title="Vous ne pouvez plus modifier cette liste.">
          Choisissez une autre liste.
        </PopupAlert>
        {Object.values(CalloutTones).map((tone) => (
          <Callout
            key={tone}
            tone={tone}
            title={`Callout ${tone}`}
            kicker={null}
            icon={Icons.GiftIcon}
            action={null}
            onDismiss={() => undefined}
          >
            Une seule fois : l&apos;extension reste connectée.
          </Callout>
        ))}
      </Section>
      <Section title="Choices">
        <ChipRow />
        <SwitchAndStepper />
        <Row>
          {Object.values(TagTones).map((tone) => (
            <Tag key={tone} tone={tone}>
              {tone}
            </Tag>
          ))}
        </Row>
      </Section>
      <Section title="Surfaces">
        <Card className="flex items-center gap-3 p-4">
          <InitialAvatar />
          <span className="flex flex-col">
            <b className="text-sm">Mariage de Léa &amp; Axel</b>
            <span className="text-xs text-muted-foreground">14 juin 2027 · 18 cadeaux</span>
          </span>
        </Card>
        <Row>
          <GiftTile />
          <BowLogo tone={BowLogoTones.BRAND} hasWordmark className="text-lg" />
          <BowLogo tone={BowLogoTones.INK} hasWordmark className="text-lg" />
        </Row>
        <Skeleton className="h-[42px] w-full" />
      </Section>
      <Section title="Icons">
        <Row>
          {LINE_ICONS.map(([name, Icon]) => (
            <span key={name} title={name}>
              <Icon />
            </span>
          ))}
        </Row>
      </Section>
    </>
  )
}

interface SectionProps {
  title: string
  children: React.ReactNode
}

function Section({ title, children }: SectionProps): React.JSX.Element {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-mono text-label text-muted-foreground uppercase">{title}</h2>
      {children}
    </section>
  )
}

function Row({ children }: { children: React.ReactNode }): React.JSX.Element {
  return <div className="flex flex-wrap items-center gap-3">{children}</div>
}

interface FieldProps {
  label: string
  children: React.ReactElement<{ id: string }>
}

function Field({ label, children }: FieldProps): React.JSX.Element {
  return (
    <div className="flex max-w-sm flex-col gap-1">
      <Label htmlFor={children.props.id} className={COMPACT_LABEL_CLASS_NAME}>
        {label}
      </Label>
      {children}
    </div>
  )
}

function InitialAvatar(): React.JSX.Element {
  return (
    <Avatar className="size-7">
      <AvatarFallback className="bg-paper-lilac text-xs">L</AvatarFallback>
    </Avatar>
  )
}

const OCCASIONS = ['Mariage', 'Naissance', 'Appart', 'Anniversaire', 'Autre']

function ChipRow(): React.JSX.Element {
  const [selected, setSelected] = useState(OCCASIONS[0])
  return (
    <Row>
      {OCCASIONS.map((occasion) => (
        <Chip
          key={occasion}
          isSelected={occasion === selected}
          onClick={() => {
            setSelected(occasion)
          }}
        >
          {occasion}
        </Chip>
      ))}
    </Row>
  )
}

function SwitchAndStepper(): React.JSX.Element {
  const [quantity, setQuantity] = useState(1)
  return (
    <Row>
      <Switch defaultChecked aria-label="Switch" />
      <Switch aria-label="Switch off" />
      <Stepper value={quantity} min={1} max={9} label="Quantité" onValueChange={setQuantity} />
    </Row>
  )
}

function doNothing(): void {
  // The gallery's forms stay on their screen
}
