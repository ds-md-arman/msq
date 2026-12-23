export interface SummaryPaymentInput {
  areaId: string
  amount: number
}

export interface AreaSummary {
  areaId: string
  total: number
  count: number
}

export function summarizeByArea(payments: SummaryPaymentInput[]): AreaSummary[] {
  const byArea = new Map<string, AreaSummary>()
  for (const payment of payments) {
    const row = byArea.get(payment.areaId) ?? { areaId: payment.areaId, total: 0, count: 0 }
    row.total += payment.amount
    row.count += 1
    byArea.set(payment.areaId, row)
  }
  return [...byArea.values()].sort((a, b) => b.total - a.total)
}

export interface DailySummaryText {
  heading: string
  title: string
  dateLabel: string
  totalLabel: string
  totalAmount: string
  countLabel: string
  count: number
  byAreaLabel: string
  rows: { name: string; amount: string; count: number }[]
}

export function buildDailySummaryText(input: DailySummaryText): string {
  const lines = [
    input.heading,
    `${input.title} - ${input.dateLabel}`,
    `${input.totalLabel}: ${input.totalAmount}`,
    `${input.countLabel}: ${input.count}`,
  ]
  if (input.rows.length > 0) {
    lines.push('', `${input.byAreaLabel}:`)
    for (const row of input.rows) {
      lines.push(`${row.name}: ${row.amount} (${row.count})`)
    }
  }
  return lines.join('\n')
}
