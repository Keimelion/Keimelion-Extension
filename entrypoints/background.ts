import { browser } from 'wxt/browser'
import { defineBackground } from 'wxt/utils/define-background'
import { restrictStorageToExtensionPages } from '@/src/auth/auth-store'
import { getSessionState } from '@/src/auth/session'
import { handleSessionMessage } from '@/src/auth/session-message-handler'

export default defineBackground(() => {
  // Registered synchronously: the message that wakes the service worker would be lost otherwise.
  browser.runtime.onMessage.addListener(handleSessionMessage)
  void startSession()
})

// Renews the access token after a browser restart; a mere worker restart finds it in storage.
async function startSession(): Promise<void> {
  await restrictStorageToExtensionPages()
  await getSessionState()
}
