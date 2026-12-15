# Keimelion Extension

Browser extension of [Keimelion](https://keimelion.app), a collaborative wishlist app. It will let a
user send the product page they are looking at to one of their lists. For now it ships the shell and
the authentication: log in from the popup, stay signed in, log out.

Built with [WXT](https://wxt.dev) (Manifest V3), React and TypeScript, on top of
[`@keimelion/sdk`](https://www.npmjs.com/package/@keimelion/sdk). Chrome is the primary target;
Firefox builds from the same code but is not released.

## Getting started

Node 24 (`.nvmrc`) and a Keimelion API on `http://localhost:3000`.

```bash
npm install
cp .env.example .env
npm run dev
```

Then open `chrome://extensions`, enable _Developer mode_, click _Load unpacked_ and pick
`.output/chrome-mv3-dev`. The extension reloads when the code changes (WXT dev server on port
3100, so it stays clear of the API).

| Script              | Role                                                |
| ------------------- | --------------------------------------------------- |
| `npm run dev`       | Dev build with hot reload (`dev:firefox`)           |
| `npm run build`     | Production build in `.output/` (`build:firefox`)    |
| `npm run lint`      | ESLint (strict + stylistic, type-checked)           |
| `npm run typecheck` | `tsc --noEmit`                                      |
| `npm test`          | Vitest, with an in-memory fake of the `browser` API |
| `npm run format`    | Prettier                                            |

## Environment

`WXT_API_URL` is the only variable. It is inlined at build time and becomes the only host permission
of the manifest. `npm run dev` reads `.env`; `npm run build` reads `.env.production` (the production
API). To build against another API, create `.env.production.local`.

## Authentication

| Data                | Where             | Lifetime                                                         |
| ------------------- | ----------------- | ---------------------------------------------------------------- |
| Access token        | `storage.session` | In the browser's memory: until the browser closes, never on disk |
| Refresh token, user | `storage.local`   | Survives a browser restart, hidden from content scripts (Chrome) |

- **The background owns the session.** The popup sends it messages and never receives a token. The
  API rotates the refresh token on every use, so two contexts refreshing at once would sign the user
  out.
- **The access token is not kept in a variable**: the browser stops the service worker after about
  30 seconds idle, and every wake-up would cost a refresh.
- **A failed refresh does not always end the session.** Offline, rate limited, API down, or email not
  verified in time: the session is kept and the popup offers a retry. Any other refusal clears it.
- **No CORS entry in the API**: the host permission lets the extension's own pages and background
  call it.

## Testing an unreleased SDK

```bash
npx yalc link @keimelion/sdk   # never `yalc add`
npm ci                         # back to the published version
```
