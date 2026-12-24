import { useRef, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { FileDown, Printer } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { saveOrShareFile } from '../lib/file-save'
import { renderReportPdf } from '../lib/report-pdf'
import { Alert } from './ui/Alert'
import { Button } from './ui/Button'
import { Modal } from './ui/Modal'

interface ReportPreviewModalProps {
  open: boolean
  onClose: () => void
  title: string
  fileName: string
  html: string
  /** Wide tables (many columns) are laid out on a landscape page. */
  landscape: boolean
  layoutWidth: number
}

export function ReportPreviewModal({
  open,
  onClose,
  title,
  fileName,
  html,
  landscape,
  layoutWidth,
}: ReportPreviewModalProps) {
  const { t } = useTranslation()
  const frameRef = useRef<HTMLIFrameElement>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const native = Capacitor.isNativePlatform()

  async function handlePdf() {
    setBusy(true)
    setFailed(false)
    try {
      const blob = await renderReportPdf(html, { layoutWidth, landscape })
      await saveOrShareFile(blob, fileName, title)
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('reports.preview')}
      size="lg"
      footer={
        <div className="flex w-full flex-wrap justify-end gap-2">
          {native ? null : (
            <Button variant="secondary" onClick={() => frameRef.current?.contentWindow?.print()}>
              <Printer className="mr-2 h-4 w-4" aria-hidden="true" />
              {t('receipt.print')}
            </Button>
          )}
          <Button loading={busy} onClick={() => void handlePdf()}>
            <FileDown className="mr-2 h-4 w-4" aria-hidden="true" />
            {native ? t('receipt.sharePdf') : t('receipt.savePdf')}
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        {failed ? <Alert tone="error">{t('receipt.pdfFailed')}</Alert> : null}
        <iframe
          ref={frameRef}
          title={t('reports.preview')}
          srcDoc={html}
          className="h-[60vh] w-full rounded-lg border border-slate-200 bg-white"
        />
      </div>
    </Modal>
  )
}
