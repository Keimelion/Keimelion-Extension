# Keimelion Extension — Claude context

Browser extension of Keimelion (WXT, Manifest V3, React 19, TypeScript). `README.md` explains the
setup and how authentication works: read it first.

## Language

Everything in this repo is in English: code, comments, tests, commits, PRs. The only French is in
`public/_locales/fr` and in `store/listing.fr.md`, the French store listing. Answer the user in
their language.

## Layout

```
src/                  # WXT srcDir: `@/` is src/, as in Keimelion-Web
  entrypoints/        # One file or folder per extension context, kept thin (WXT convention)
    background.ts     # Service worker: registers listeners synchronously, owns the session
    popup/            # React popup
    product-reader.content.ts  # Injected on demand into the active tab, returns the product draft
    design-system/    # Dev-only gallery of every component, skipped in builds
  components/
    ui/, shared/, icons/  # Copied from Keimelion-Web (same paths), see "Design system"
    popup/            # The extension's own components: popup shell, alert, gift tile, link
  lib/                # utils.ts and brand.ts copied from the web app; i18n, theme, web-app URLs
  styles/             # tokens.css + globals.css copied from the web app, bundled fonts
  auth/               # Session: store, refresh, messages between popup and background
  gifts/              # Lists and gifts: popup messages, background handler, last-used list
  account/            # Account settings: the language, aligned with the account's
  product/            # Product read from the open page: draft schema, injection, readProduct
    readers/          # Extraction strategies: generic (JSON-LD, microdata, meta, heading), registry
  api/                # apiHttpClient: authenticated SDK client for features
  config/env.ts       # Validated environment
  test/               # Vitest setup, API mocks, renderWithIntl
public/_locales/      # en and fr messages
store/                # Chrome Web Store: listing texts, privacy answers, assets, submission steps
```

## Rules

- **Coding standards** are those of the other Keimelion repos: explicit return types, no `else`,
  `interface` over `type`, `import type`, `null` over `undefined`, no abbreviations, no magic values,
  Zod at every boundary, named exports (entrypoints excepted, WXT needs a default export).
- **Every API call runs in the background**, through `apiHttpClient` composed with the SDK domain
  factories (`createListsClient(apiHttpClient)`), never `createClient()` (it bundles every domain)
  and never a raw `fetch`. Other contexts ask for it with a message validated by Zod.
- **Tokens never leave the background**: not in a message, not in a log.
- **The contract comes from `@keimelion/sdk`**, pinned to an exact version. Never redeclare a schema,
  an enum or an error code; a contract change ships in the SDK first.
- **Service worker**: no state in module variables unless losing it is harmless. Register listeners
  synchronously in `defineBackground`.
- **User-facing strings** go through `useTranslate()` (or `translate()` outside React), in both `en`
  and `fr`. Ids follow the web app (`login.forgot_password`), stored with `__` for each `.` in
  `public/_locales/*/messages.json`; values are `{name}` placeholders. Text with links or emphasis
  uses `<tag>…</tag>` and `useTranslateRich()`, as in the web app. French must read as written by
  a native speaker.
- **Permissions**: adding one triggers a warning for every installed user. Ask before adding any.
  Pages are read with `activeTab` + `scripting` only: nothing is declared in `content_scripts` and
  there is no host permission besides the API, so a script runs on a page only once the user opens
  the popup on it. `externally_connectable` (Chrome builds) opens the background to the web app's
  pages only (`WXT_WEB_APP_URL`); the handler also checks the sender's origin.
- **Page reading**: readers (`src/product/readers/`) are pure, synchronous functions of a
  `Document` (no DOM change, no network, no console), tested on HTML fixtures. `readProduct` runs
  the page's shop reader if any, then the generic ones, and takes each field from the first reader
  giving a value its SDK schema accepts; one the API would refuse is dropped. A reader that throws
  counts as finding nothing. Price and currency always come from the same reader.
- **API calls**: the background makes them (`src/gifts/gifts.ts`) and answers the popup's messages
  with a `GiftResult`: data, or the error code and rejected fields. The popup never calls the API.
- **Adding a shop reader**: one file `src/product/readers/sites/<shop>.reader.ts` exporting a
  `SiteProductReader` (`name`, `domains`, `read`), its HTML fixtures and tests, and one line in
  `SITE_READERS` (`readers.registry.ts`). A domain matches its subdomains (`fnac.com` covers
  `www.fnac.com`), as in the API's scrapers. Fill only what the shop's page gives better than the
  generic readers; leave the rest null.
- **Imports**: WXT auto-imports are off. `@/` is `src/` (`@/auth/session`), as in Keimelion-Web.

## Design system

The extension shares Keimelion-Web's design system by **copy**, until both consume a shared design
repo. The repo stays self-contained: no submodule, no `file:` dependency, no path to another repo.

- `src/styles/tokens.css`, `src/styles/globals.css` (the web's `src/app/globals.css`), `src/lib/utils.ts`,
  and the files under `src/components/{ui,shared,icons}` are copies. Each starts with
  `Copied from Keimelion-Web <path>, keep in sync`. Keep them identical: a change goes to the web
  app first, then is copied again. The only allowed differences are noted in that header.
- Need another web component? Copy it with its tests to the same path, add the header, and add its
  line to `src/components/icons/index.ts` for an icon. Never redraw what the web app already has.
- What belongs to the extension only lives in `src/components/popup/`.
- Colours come from the tokens: ESLint rejects hex colours in `src/`.
- Fonts are bundled (`src/styles/fonts.css`, latin subset): never load anything from a remote host.
- The gallery (`chrome-extension://<id>/design-system.html` under `npm run dev`) shows every
  component in light and dark. Add a new component to it.

## Workflow

Branches start from `dev` and PRs target `dev` (squash). Commit and PR titles:
`<type>: <identifier> <short description> (KEI-N)`. Before a PR: `npm run lint`, `npm run typecheck`,
`npm test`, `npm run build`.

Each release submits its store package (`publish-store` in `release.yml`), which goes live once
Google approves it: `store/README.md` has the steps. A change visible in the popup may need new
store screenshots, and a change in what the extension reads, stores or sends needs
`store/privacy-practices.md` and the web app's privacy policy updated with it.
