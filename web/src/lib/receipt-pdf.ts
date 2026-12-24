import { saveOrShareFile } from './file-save'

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

export const saveOrShareReceiptPdf = saveOrShareFile
