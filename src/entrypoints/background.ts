import { browser } from 'wxt/browser'
import { defineBackground } from 'wxt/utils/define-background'
import { handleAccountMessage } from '@/account/account-message-handler'
import { restrictStorageToExtensionPages } from '@/auth/auth-store'
import { getSessionState } from '@/auth/session'
import { handleSessionMessage } from '@/auth/session-message-handler'
import { handleGiftMessage } from '@/gifts/gift-message-handler'

export default defineBackground(() => {
  // Registered synchronously: the message that wakes the service worker would be lost otherwise.
  browser.runtime.onMessage.addListener(handleSessionMessage)
  browser.runtime.onMessage.addListener(handleGiftMessage)
  browser.runtime.onMessage.addListener(handleAccountMessage)
  void startSession()
})

// Renews the access token after a browser restart; a mere worker restart finds it in storage.
async function startSession(): Promise<void> {
  await restrictStorageToExtensionPages()
  await getSessionState()
}
