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

Every release submits itself. When semantic-release publishes a version on `main`, the
`publish-store` job of `.github/workflows/release.yml` builds the zip from the new tag, checks its
manifest and submits it for review through the Chrome Web Store API v2. No new version, no upload.

1. Before the release: a new permission shows a warning to every installed user and disables the
   extension until they accept it, so ask before adding one.
2. The API does not cover the listing, the screenshots or the privacy answers. When they change,
   update them by hand in the dashboard, from this folder.
3. Once approved, the version goes live by itself. Release the API and web app changes it depends on
   first. Users keep the previous version until then, so an API change that breaks it leaves them
   without a working extension for the whole review.

If the job fails, fix the cause and use **Re-run failed jobs** on the run: only the submission runs
again, not the release. A submission can be refused while the previous version is still in review:
wait for the review, or cancel it in the dashboard, then re-run. To submit by hand, build the
package as above and upload it under **Package**.

### Credentials

The job signs in as a Google Cloud service account, with four GitHub Actions secrets of this repo:

| Secret                                | Value                                                |
| ------------------------------------- | ---------------------------------------------------- |
| `CHROME_EXTENSION_ID`                 | Item id, at the end of the store listing's URL       |
| `CHROME_PUBLISHER_ID`                 | Dashboard, **Publisher > Settings**                  |
| `CHROME_SERVICE_ACCOUNT_CLIENT_EMAIL` | `client_email` of the service account's JSON key     |
| `CHROME_SERVICE_ACCOUNT_PRIVATE_KEY`  | `private_key` of the JSON key, with real line breaks |

First setup:

1. In the [Google Cloud Console](https://console.cloud.google.com), create or pick a project and
   enable the **Chrome Web Store API**.
2. Create a [service account](https://console.cloud.google.com/iam-admin/serviceaccounts), without
   any role.
3. In the store dashboard, **Account** section, add the service account's email. A publisher accepts
   only one.
4. On the service account, **Keys > Add key > Create new key > JSON**, then:

   ```sh
   gh secret set CHROME_EXTENSION_ID
   gh secret set CHROME_PUBLISHER_ID
   jq -r .client_email key.json | gh secret set CHROME_SERVICE_ACCOUNT_CLIENT_EMAIL
   jq -r .private_key key.json | gh secret set CHROME_SERVICE_ACCOUNT_PRIVATE_KEY
   ```

   `jq -r` writes the real line breaks the signature needs: pasting the raw JSON value, with its
   `\n`, fails.

5. Delete `key.json`.

To renew the key: create a new one, set the two `CHROME_SERVICE_ACCOUNT_*` secrets again, then
delete the old key in the Google Cloud Console. The key has no refresh token to renew.
