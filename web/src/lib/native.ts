import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { StatusBar, Style } from '@capacitor/status-bar'
import { shouldExitOnBack } from './back-button.ts'

export function initNative(
  navigate: (delta: number) => void,
  getPathname: () => string,
): () => void {
  if (!Capacitor.isNativePlatform()) return () => {}

  void StatusBar.setOverlaysWebView({ overlay: false }).catch(() => {})
  void StatusBar.setStyle({ style: Style.Dark }).catch(() => {})
  void StatusBar.setBackgroundColor({ color: '#047857' }).catch(() => {})

  const handle = App.addListener('backButton', ({ canGoBack }) => {
    if (shouldExitOnBack(getPathname(), canGoBack)) {
      void App.exitApp()
    } else {
      navigate(-1)
    }
  })

  return () => {
    void handle.then((h) => h.remove())
  }
}
