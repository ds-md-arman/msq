export interface ReceiptData {
  receiptId: string
  mosqueName: string
  mosqueContact?: string
  mosqueAddress?: string
  familyName: string
  houseLabel: string
  areaName: string
  contributionType: string
  period: string
  amountLabel: string
  paymentMethodLabel: string
  collectedOn: string
  collectorName: string
  reference?: string
  note?: string
}

function esc(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

export function buildReceiptHtml(data: ReceiptData, labels: Record<string, string>): string {
  const row = (label: string, value: string) =>
    value
      ? `<tr><td class="k">${esc(label)}</td><td class="v">${esc(value)}</td></tr>`
      : ''
  return `<!doctype html><html><head><meta charset="utf-8"/>
<title>${esc(labels.receipt)} ${esc(data.receiptId)}</title>
<style>
  body{font-family:Arial,Helvetica,sans-serif;color:#0f172a;margin:0;padding:24px;background:#f8fafc}
  .sheet{max-width:720px;margin:0 auto;background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:28px}
  h1{margin:0;font-size:22px;color:#047857}.muted{color:#64748b;font-size:13px;margin-top:4px}
  .top{display:flex;justify-content:space-between;gap:16px;align-items:flex-start;border-bottom:1px solid #e2e8f0;padding-bottom:16px;margin-bottom:16px}
  .badge{display:inline-block;background:#ecfdf5;color:#047857;border:1px solid #a7f3d0;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700}
  table{width:100%;border-collapse:collapse} td{padding:8px 0;vertical-align:top;font-size:14px}
  .k{color:#64748b;width:42%}.v{color:#0f172a;font-weight:500}
  .amount{margin-top:16px;padding:14px 16px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;display:flex;justify-content:space-between;align-items:center}
  .amount .k{font-size:13px}.amount .v{font-size:24px;font-weight:700;color:#047857}
  .foot{margin-top:20px;padding-top:12px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;display:flex;justify-content:space-between;gap:12px}
  @media print{body{background:#fff;padding:0}.sheet{border:none;border-radius:0;max-width:none}}
</style></head><body>
<div class="sheet">
  <div class="top">
    <div><h1>${esc(data.mosqueName || labels.mosqueName)}</h1><div class="muted">${esc(labels.receiptSubtitle)}</div>${data.mosqueContact ? `<div class="muted">${esc(data.mosqueContact)}</div>` : ''}${data.mosqueAddress ? `<div class="muted">${esc(data.mosqueAddress)}</div>` : ''}</div>
    <div style="text-align:right"><div class="badge">${esc(labels.paid)}</div><div class="muted" style="margin-top:8px">${esc(labels.receiptNo)}</div><div style="font-weight:700">${esc(data.receiptId)}</div></div>
  </div>
  <table>
    ${row(labels.family, data.familyName)}
    ${row(labels.house, data.houseLabel)}
    ${row(labels.area, data.areaName)}
    ${row(labels.contributionType, data.contributionType)}
    ${row(labels.period, data.period)}
    ${row(labels.paymentMethod, data.paymentMethodLabel)}
    ${row(labels.collectedOn, data.collectedOn)}
    ${row(labels.collector, data.collectorName)}
    ${row(labels.reference, data.reference ?? '')}
    ${row(labels.note, data.note ?? '')}
  </table>
  <div class="amount"><span class="k">${esc(labels.amountPaid)}</span><span class="v">${esc(data.amountLabel)}</span></div>
  <div class="foot"><span>${esc(labels.generatedAt)}: ${esc(new Date().toLocaleString())}</span><span>${esc(labels.computerGenerated)}</span></div>
</div>
<script>window.onload=function(){window.print();}</script>
</body></html>`
}

export function openReceiptPrint(data: ReceiptData, labels: Record<string, string>): void {
  const html = buildReceiptHtml(data, labels)
  const win = window.open('', '_blank')
  if (!win) {
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${data.receiptId}.html`
    a.click()
    URL.revokeObjectURL(url)
    return
  }
  win.document.open()
  win.document.write(html)
  win.document.close()
}

export function buildReceiptText(data: ReceiptData, labels: Record<string, string>): string {
  const line = (label: string, value?: string) => (value ? `${label}: ${value}` : '')
  return [
    data.mosqueName || labels.mosqueName,
    `${labels.receipt} - ${labels.paid}`,
    line(labels.receiptNo, data.receiptId),
    line(labels.family, data.familyName),
    line(labels.house, data.houseLabel),
    line(labels.area, data.areaName),
    line(labels.contributionType, data.contributionType),
    line(labels.period, data.period),
    line(labels.paymentMethod, data.paymentMethodLabel),
    line(labels.collectedOn, data.collectedOn),
    line(labels.collector, data.collectorName),
    line(labels.reference, data.reference),
    line(labels.note, data.note),
    line(labels.amountPaid, data.amountLabel),
  ]
    .filter(Boolean)
    .join('\n')
}
