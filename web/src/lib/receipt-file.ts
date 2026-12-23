export function receiptFileName(receiptId: string): string {
  const safe = receiptId.trim().replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '')
  return safe ? `receipt-${safe}.pdf` : 'receipt.pdf'
}

export function stripDataUriPrefix(value: string): string {
  const marker = ';base64,'
  const index = value.indexOf(marker)
  return index === -1 ? value : value.slice(index + marker.length)
}
