# Privacy practices

Answers for the Privacy practices tab of the Chrome Web Store dashboard. Keep them in step with the
manifest (`wxt.config.ts`) and with the web app's privacy policy (browser extension section).

## Single purpose

Add the product shown on the current page to the user's Keimêlion wishlist: when the user opens the
popup on a shop page, the extension reads the product's name, price, image and link, lets the user
pick one of their lists, and adds the product to it.

## Permission justifications

**storage**

Keeps the user's Keimêlion session (so they stay signed in, with their username, email address and
the address of their profile picture), the last list they added to, and their
language and theme choices. Nothing else is stored, and nothing leaves the browser through storage.

**activeTab**

Reads the product on the tab where the user opened the popup, only after that click, so the name,
price and photo are filled in for them. The extension has no access to any other tab, and none to
this one before the click.

**scripting**

Runs the extension's own bundled product reader (`content-scripts/product-reader.js`) on that same
tab, once, right after the user opens the popup. It only reads the page (structured product data,
meta tags, heading) and returns the product; it changes nothing on the page.

**Host permission: `https://api.keimelion.app/*`**

The Keimêlion API: signing in, listing the user's wishlists, adding the product to one, uploading
the photo chosen in manual entry. It is the only host the extension sends data to; the popup also
loads the user's profile picture from Keimêlion's image storage.

`externally_connectable` (`https://app.keimelion.app/*`) is not a permission and needs no
justification. It lets the Keimêlion web app hand the extension a single-use code after the user
signs in there, so they do not have to sign in twice.

## Remote code

No, I am not using remote code. Every script is in the package; the extension loads no script,
style or font from any host.

## Data usage

Tick:

- **Personally identifiable information**: the user's username, email address and profile
  picture, shown in the popup; the email address is also used to sign in.
- **Authentication information**: the password, sent to the Keimêlion API at sign-in and never
  stored; the session tokens that keep the user signed in.
- **Website content**: the name, price, currency, image, link and barcode (GTIN) of the product on
  the page where the user opens the popup, sent to Keimêlion only when they add it.

Leave unticked: health information, financial and payment information, personal communications,
location, web history (the extension never reads the list of pages visited, only the page where
the user opens it, on their click), user activity.

Certify all three:

- I do not sell or transfer user data to third parties, outside of the approved use cases.
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose.
- I do not use or transfer user data to determine creditworthiness or for lending purposes.

## Privacy policy

https://app.keimelion.app/legal#privacy
