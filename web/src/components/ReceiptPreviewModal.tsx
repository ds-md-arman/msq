import { useRef, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { FileDown, Printer, Share2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { receiptFileName } from '../lib/receipt-file'
import { renderReceiptPdf, saveOrShareReceiptPdf } from '../lib/receipt-pdf'
import { shareText } from '../lib/share'
import { Alert } from './ui/Alert'
import { Button } from './ui/Button'
import { Modal } from './ui/Modal'

interface ReceiptPreviewModalProps {
  open: boolean
  onClose: () => void
  receiptId: string
  title: string
  html: string
  text: string
}

export function ReceiptPreviewModal({
  open,
  onClose,
  receiptId,
  title,
  html,
  text,
}: ReceiptPreviewModalProps) {
  const { t } = useTranslation()
  const frameRef = useRef<HTMLIFrameElement>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const native = Capacitor.isNativePlatform()

  async function handlePdf() {
    setBusy(true)
    setFailed(false)
    try {
      const blob = await renderReceiptPdf(html)
      await saveOrShareReceiptPdf(blob, receiptFileName(receiptId), title)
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
      title={t('receipt.preview')}
      size="lg"
      footer={
        <div className="flex w-full flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={() => void shareText(title, text)}>
            <Share2 className="mr-2 h-4 w-4" aria-hidden="true" />
            {t('receipt.shareText')}
          </Button>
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
          title={t('receipt.preview')}
          srcDoc={html}
          className="h-[55vh] w-full rounded-lg border border-slate-200 bg-white"
        />
      </div>
    </Modal>
  )
}
