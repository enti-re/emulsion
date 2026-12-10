import * as Updates from 'expo-updates'
import { useEffect } from 'react'
import { AppState } from 'react-native'

/**
 * Checks for a new over-the-air update when the app opens or comes back to the
 * foreground, downloads it, and reloads, so pushed changes show up within
 * seconds. Does nothing in development or when updates aren't configured yet.
 */
export function useLiveUpdates() {
  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return

    let checking = false
    const check = async () => {
      if (checking) return
      checking = true
      try {
        const result = await Updates.checkForUpdateAsync()
        if (result.isAvailable) {
          await Updates.fetchUpdateAsync()
          await Updates.reloadAsync()
        }
      } catch {
        // Offline or no update server yet: keep running the current version.
      } finally {
        checking = false
      }
    }

    check()
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') check()
    })
    return () => sub.remove()
  }, [])
}
