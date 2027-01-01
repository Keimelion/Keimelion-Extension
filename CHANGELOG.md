## [1.1.2](https://github.com/Keimelion/Keimelion-Extension/compare/v1.1.1...v1.1.2) (2027-01-01)

### Bug Fixes

* popup links, externally_connectable move to keimelion.app (KEI-320) ([#44](https://github.com/Keimelion/Keimelion-Extension/issues/44)) ([899244f](https://github.com/Keimelion/Keimelion-Extension/commit/899244f066435e7fad2df7535dd33685e5c2151a))

## [1.1.1](https://github.com/Keimelion/Keimelion-Extension/compare/v1.1.0...v1.1.1) (2026-12-30)

### Bug Fixes

* account show the profile picture (KEI-317) ([#42](https://github.com/Keimelion/Keimelion-Extension/issues/42)) ([cbcd5cf](https://github.com/Keimelion/Keimelion-Extension/commit/cbcd5cf2e71334fb25a070e837f194504e135365))

## [1.1.0](https://github.com/Keimelion/Keimelion-Extension/compare/v1.0.0...v1.1.0) (2026-12-26)

### Features

* softer theme and language change, log out in danger colours, undo as a button (KEI-272) ([#18](https://github.com/Keimelion/Keimelion-Extension/issues/18)) ([13937d2](https://github.com/Keimelion/Keimelion-Extension/commit/13937d20dbb65978420a4c445992dedcb8f648ad))

### Bug Fixes

* auth read users without first and last name (KEI-299) ([#31](https://github.com/Keimelion/Keimelion-Extension/issues/31)) ([80fac9c](https://github.com/Keimelion/Keimelion-Extension/commit/80fac9c5bbecc498ba4739620b7b2488de4c3cea))

## [1.0.0](https://github.com/Keimelion/Keimelion-Extension/compare/v0.0.0...v1.0.0) (2026-12-19)

### ⚠ BREAKING CHANGES

* first stable release. A breaking change now bumps the major version.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

* chore: Node 26 for CI, releases and builds (KEI-279)

semantic-release 26 and its plugins require Node >=26.13: the release run fails on Node 24.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

* chore: pin @keimelion/sdk 1.0.0 (KEI-279)

Same code as 0.2.0-dev.54: the first stable release of the SDK.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

### Features

* account menu in the popup header (KEI-272) ([#9](https://github.com/Keimelion/Keimelion-Extension/issues/9)) ([55151e8](https://github.com/Keimelion/Keimelion-Extension/commit/55151e8dd9f55baf02b025efb98ab15b85b8f6c2))
* add a photo in manual entry (KEI-273) ([#10](https://github.com/Keimelion/Keimelion-Extension/issues/10)) ([b6d4bfd](https://github.com/Keimelion/Keimelion-Extension/commit/b6d4bfd2ef621f151b5178ea1dd7ef707c0a0462))
* add the product of the open page to a list from the popup (KEI-127) ([#6](https://github.com/Keimelion/Keimelion-Extension/issues/6)) ([834dc3b](https://github.com/Keimelion/Keimelion-Extension/commit/834dc3bd9593a74af077494fcd8e17cd24b3fa9a))
* align the language with the account (KEI-275) ([#11](https://github.com/Keimelion/Keimelion-Extension/issues/11)) ([6858377](https://github.com/Keimelion/Keimelion-Extension/commit/6858377d340806f39cfded7583fa84724f69686d))
* create a list from the popup (KEI-271) ([#8](https://github.com/Keimelion/Keimelion-Extension/issues/8)) ([95c4a2d](https://github.com/Keimelion/Keimelion-Extension/commit/95c4a2d1ecaefa256e849646300acdd91fefbe44))
* extension scaffold WXT, popup login and persistent session (KEI-125) ([#1](https://github.com/Keimelion/Keimelion-Extension/issues/1)) ([5594e02](https://github.com/Keimelion/Keimelion-Extension/commit/5594e02886d0080e09810addeb85a22d11515b9a))
* open a session from the web app's single-use code (KEI-128) ([#14](https://github.com/Keimelion/Keimelion-Extension/issues/14)) ([704545a](https://github.com/Keimelion/Keimelion-Extension/commit/704545a3e3bb66a26f6e93ba95360eefbfd67886))
* read Cdiscount pages, whose JSON-LD type is lowercase (KEI-237) ([#13](https://github.com/Keimelion/Keimelion-Extension/issues/13)) ([848640e](https://github.com/Keimelion/Keimelion-Extension/commit/848640e5d1558c637131933b2a218f742bff369e))
* read the product from the open page when the popup opens (KEI-126) ([#5](https://github.com/Keimelion/Keimelion-Extension/issues/5)) ([996c2b3](https://github.com/Keimelion/Keimelion-Extension/commit/996c2b36e39b6030bc970aad59c18c53b3aa1c15))
* read the product of Amazon pages with a dedicated reader (KEI-237) ([#7](https://github.com/Keimelion/Keimelion-Extension/issues/7)) ([8b2fb92](https://github.com/Keimelion/Keimelion-Extension/commit/8b2fb9243f97d6c3b9bcd2b1aae37098b03fcae1))
* session expired screen (KEI-276) ([#12](https://github.com/Keimelion/Keimelion-Extension/issues/12)) ([01137c1](https://github.com/Keimelion/Keimelion-Extension/commit/01137c16aef672589d02225a6523296edfdc5a5d))
* sign up from the popup (KEI-269) ([#3](https://github.com/Keimelion/Keimelion-Extension/issues/3)) ([92c12d7](https://github.com/Keimelion/Keimelion-Extension/commit/92c12d7f5705d14dcd2f2e32c1d5783b8edf474b))

### Bug Fixes

* a username taken by another account shows under the username field (KEI-270) ([#4](https://github.com/Keimelion/Keimelion-Extension/issues/4)) ([ddacf47](https://github.com/Keimelion/Keimelion-Extension/commit/ddacf47c6fa40058049421ed5655118e5fb4c0cf))

### Miscellaneous Chores

* release 1.0.0, breaking changes bump the major version (KEI-279) ([#16](https://github.com/Keimelion/Keimelion-Extension/issues/16)) ([e19e667](https://github.com/Keimelion/Keimelion-Extension/commit/e19e667e3bc3a986bd3694bc9cb9d7f150ac97f3))
