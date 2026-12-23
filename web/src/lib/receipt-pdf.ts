import { Capacitor } from '@capacitor/core'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { stripDataUriPrefix } from './receipt-file'

const PAGE_WIDTH_MM = 148
const MARGIN_MM = 8

export async function renderReceiptPdf(html: string): Promise<Blob> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import('html2canvas'),
    import('jspdf'),
  ])

  const frame = document.createElement('iframe')
  frame.setAttribute('aria-hidden', 'true')
  frame.style.cssText =
    'position:fixed;left:-10000px;top:0;width:560px;height:900px;border:0;visibility:hidden'
  document.body.appendChild(frame)

  try {
    await new Promise<void>((resolve) => {
      frame.onload = () => resolve()
      frame.srcdoc = html
    })
    const doc = frame.contentDocument
    if (!doc) throw new Error('receipt frame unavailable')
    await doc.fonts?.ready
    doc.body.style.background = '#ffffff'
    frame.style.height = `${doc.body.scrollHeight + 24}px`

    const canvas = await html2canvas(doc.body, { scale: 2, backgroundColor: '#ffffff' })
    const contentWidth = PAGE_WIDTH_MM - MARGIN_MM * 2
    const contentHeight = (canvas.height * contentWidth) / canvas.width
    const pageHeight = contentHeight + MARGIN_MM * 2

    const pdf = new jsPDF({ unit: 'mm', format: [PAGE_WIDTH_MM, pageHeight], compress: true })
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', MARGIN_MM, MARGIN_MM, contentWidth, contentHeight)
    return pdf.output('blob')
  } finally {
    frame.remove()
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(reader.error)
    reader.onloadend = () => resolve(stripDataUriPrefix(String(reader.result)))
    reader.readAsDataURL(blob)
  })
}

export async function saveOrShareReceiptPdf(
  blob: Blob,
  fileName: string,
  title: string,
): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    const data = await blobToBase64(blob)
    const saved = await Filesystem.writeFile({ path: fileName, data, directory: Directory.Cache })
    try {
      await Share.share({ title, files: [saved.uri], dialogTitle: title })
    } catch {
      // user closed the share sheet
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
