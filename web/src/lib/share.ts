import { Share } from '@capacitor/share'

export async function shareText(title: string, text: string): Promise<void> {
  try {
    await Share.share({ title, text, dialogTitle: title })
  } catch {
    // user closed the share sheet
  }
}
