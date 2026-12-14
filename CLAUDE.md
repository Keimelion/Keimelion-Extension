# Keimelion Extension — Claude context

Browser extension of Keimelion (WXT, Manifest V3, React 19, TypeScript). `README.md` explains the
setup and how authentication works: read it first.

## Language

Everything in this repo is in English: code, comments, tests, commits, PRs. The only French is in
`public/_locales/fr`. Answer the user in their language.

## Layout

```
entrypoints/          # One file or folder per extension context, kept thin (WXT convention)
  background.ts       # Service worker: registers listeners synchronously, owns the session
  popup/              # React popup
src/
  auth/               # Session: store, refresh, messages between popup and background
  api/                # apiHttpClient: authenticated SDK client for features
  config/env.ts       # Validated environment
  test/               # Vitest setup and API mocks
public/_locales/      # en and fr messages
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
- **User-facing strings** go through `browser.i18n.getMessage`, in both `en` and `fr`. French must
  read as written by a native speaker.
- **Permissions**: adding one triggers a warning for every installed user. Ask before adding any.
- **Imports**: WXT auto-imports are off. `@/` is the repo root (`@/src/auth/session`).

## Workflow

Branches start from `dev` and PRs target `dev` (squash). Commit and PR titles:
`<type>: <identifier> <short description> (KEI-N)`. Before a PR: `npm run lint`, `npm run typecheck`,
`npm test`, `npm run build`.
