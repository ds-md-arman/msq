import { Capacitor } from '@capacitor/core'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { stripDataUriPrefix } from './receipt-file'

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(reader.error)
    reader.onloadend = () => resolve(stripDataUriPrefix(String(reader.result)))
    reader.readAsDataURL(blob)
  })
}

/**
 * Gives the person a file.
 * In the Android app a normal browser download does nothing, so the file is written to
 * the app cache and the system share sheet opens (save to Drive, Files, WhatsApp, email).
 * In a browser it is a normal download.
 */
export async function saveOrShareFile(blob: Blob, fileName: string, title: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    const data = await blobToBase64(blob)
    const saved = await Filesystem.writeFile({ path: fileName, data, directory: Directory.Cache })
    try {
      await Share.share({ title, files: [saved.uri], dialogTitle: title })
    } catch {
      // person closed the share sheet
    }
    return
  }

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
