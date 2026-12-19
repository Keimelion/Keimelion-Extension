# Chrome Web Store

Everything the Chrome Web Store asks for, ready to paste and upload. The developer account, its
registration fee and the submission itself are done by the owner of the publisher account.

| File                             | Goes to                                                |
| -------------------------------- | ------------------------------------------------------ |
| `listing.en.md`, `listing.fr.md` | Store listing tab, one per language                    |
| `privacy-practices.md`           | Privacy practices tab                                  |
| `assets/`                        | Store listing tab: icon, screenshots, small promo tile |

`listing.fr.md` is the only French outside `public/_locales/fr`: it is pasted as is into the
French store listing.

## Build the package

The version comes from semantic-release, so the package is built from a release tag, never from
`dev`:

```sh
git switch --detach vX.Y.Z
npm ci
npm run zip   # .output/keimelion-extension-X.Y.Z-chrome.zip
```

`npm run zip` builds in production mode with `.env.production`. Check the manifest of the zip
before uploading it (`unzip -p .output/*-chrome.zip manifest.json`):

- no `key` (the dev key exists only outside production builds);
- `host_permissions` is `https://api.keimelion.app/*` only;
- `externally_connectable.matches` is `https://app.keimelion.app/*` only;
- `version` is the release tag's.

## Assets

| File                                     | Store field                  | Size                                            |
| ---------------------------------------- | ---------------------------- | ----------------------------------------------- |
| `store-icon-128.png`                     | Store icon                   | 128x128, 96x96 artwork with transparent padding |
| `screenshot-en-*.png`                    | Screenshots, English listing | 1280x800                                        |
| `screenshot-fr-*.png`                    | Screenshots, French listing  | 1280x800                                        |
| `promo-tile-en.png`, `promo-tile-fr.png` | Small promo tile             | 440x280                                         |

The screenshots show the real popup, built from this repo, against a local API, on a fictional
shop page ("Atelier Sable", `demo-shop.example`). Retake them when the popup changes visibly.

## First submission

1. Register the publisher account at <https://chrome.google.com/webstore/devconsole> (one-time
   fee) and verify the contact email.
2. **New item**, upload the zip.
3. **Store listing**, English (default) then French, from `listing.*.md`; upload the assets.
4. **Privacy practices**, from `privacy-practices.md`.
5. **Distribution**: public, all regions.
6. **Submit for review**. Keep "publish automatically after review" off, to publish once the web
   app is ready (next step).
7. Once approved, copy the item id from the dashboard, then:
   - set `NEXT_PUBLIC_EXTENSION_ID` to it in the web app's production environment and redeploy;
   - publish the item;
   - point the web app's `/extension` page to the store listing.

## Updates

Build the zip from the new release tag, upload it under **Package**, submit. Update the listing
and the screenshots in the same review when the popup changed. A new permission shows a warning
to every installed user and disables the extension until they accept it: ask before adding one.
