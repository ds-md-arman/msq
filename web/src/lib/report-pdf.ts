import { pickPageSlices } from './page-breaks'

const A4_LONG_MM = 297
const A4_SHORT_MM = 210
const MARGIN_MM = 8
const MAX_CANVAS_PX = 15000

export interface ReportPdfOptions {
  /** Width of the page the report is laid out on, in CSS pixels. */
  layoutWidth: number
  landscape: boolean
}

export async function renderReportPdf(html: string, options: ReportPdfOptions): Promise<Blob> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import('html2canvas'),
    import('jspdf'),
  ])

  const frame = document.createElement('iframe')
  frame.setAttribute('aria-hidden', 'true')
  frame.style.cssText = `position:fixed;left:-10000px;top:0;width:${options.layoutWidth}px;height:900px;border:0;visibility:hidden`
  document.body.appendChild(frame)

  try {
    await new Promise<void>((resolve) => {
      frame.onload = () => resolve()
      frame.srcdoc = html
    })
    const doc = frame.contentDocument
    if (!doc) throw new Error('report frame unavailable')
    await doc.fonts?.ready
    frame.style.height = `${doc.body.scrollHeight + 24}px`

    const bodyHeight = doc.body.scrollHeight
    const bodyTop = doc.body.getBoundingClientRect().top
    const scale = Math.max(0.75, Math.min(2, MAX_CANVAS_PX / Math.max(bodyHeight, 1)))
    const canvas = await html2canvas(doc.body, { scale, backgroundColor: '#ffffff' })

    const pageW = options.landscape ? A4_LONG_MM : A4_SHORT_MM
    const pageH = options.landscape ? A4_SHORT_MM : A4_LONG_MM
    const contentW = pageW - MARGIN_MM * 2
    const contentH = pageH - MARGIN_MM * 2 - 6 // room for the page number
    const pxPerMm = canvas.width / contentW
    const pagePx = Math.floor(contentH * pxPerMm)

    const rowBottoms = Array.from(doc.querySelectorAll('tr')).map(
      (row) => (row.getBoundingClientRect().bottom - bodyTop) * scale,
    )
    const slices = pickPageSlices(canvas.height, pagePx, rowBottoms)

    const pdf = new jsPDF({
      unit: 'mm',
      format: 'a4',
      orientation: options.landscape ? 'landscape' : 'portrait',
      compress: true,
    })
    slices.forEach((slice, index) => {
      if (index > 0) pdf.addPage()
      const heightPx = Math.max(1, Math.round(slice.end - slice.start))
      const part = document.createElement('canvas')
      part.width = canvas.width
      part.height = heightPx
      const context = part.getContext('2d')
      if (!context) throw new Error('canvas unavailable')
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, part.width, part.height)
      context.drawImage(canvas, 0, Math.round(slice.start), canvas.width, heightPx, 0, 0, canvas.width, heightPx)
      pdf.addImage(part.toDataURL('image/jpeg', 0.9), 'JPEG', MARGIN_MM, MARGIN_MM, contentW, heightPx / pxPerMm)
      pdf.setFontSize(8)
      pdf.setTextColor(100)
      pdf.text(`${index + 1} / ${slices.length}`, pageW / 2, pageH - 4, { align: 'center' })
    })
    return pdf.output('blob')
  } finally {
    frame.remove()
  }
}
