export interface ReportTable {
  /** Lines at the top: mosque name, address, contact. */
  heading: string[]
  title: string
  subtitle?: string
  columns: string[]
  rows: string[][]
  /** Optional last row, for example the grand total. */
  totals?: string[]
  /** Zero-based column positions that hold numbers; they are right-aligned. */
  numericColumns?: number[]
  generatedLabel?: string
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

export function buildReportHtml(table: ReportTable, lang: string): string {
  const numeric = new Set(table.numericColumns ?? [])
  const cell = (tag: 'th' | 'td', value: string, index: number) =>
    `<${tag}${numeric.has(index) ? ' class="num"' : ''}>${escapeHtml(value)}</${tag}>`
  const head = table.columns.map((c, i) => cell('th', c, i)).join('')
  const body = table.rows
    .map((row) => `<tr>${row.map((c, i) => cell('td', c, i)).join('')}</tr>`)
    .join('')
  const totals = table.totals
    ? `<tr class="total">${table.totals.map((c, i) => cell('td', c, i)).join('')}</tr>`
    : ''
  const heading = table.heading
    .filter(Boolean)
    .map((line, i) => `<p class="${i === 0 ? 'mosque' : 'line'}">${escapeHtml(line)}</p>`)
    .join('')

  return `<!doctype html>
<html lang="${escapeHtml(lang)}"><head><meta charset="utf-8">
<style>
  body { margin: 0; padding: 16px; background: #fff; color: #0f172a; font-family: "Noto Sans Bengali", Inter, system-ui, sans-serif; font-size: 12px; }
  .head { text-align: center; margin-bottom: 12px; }
  .mosque { margin: 0; font-size: 18px; font-weight: 700; }
  .line { margin: 2px 0 0; color: #475569; }
  h1 { margin: 8px 0 0; font-size: 15px; }
  .sub { margin: 2px 0 0; color: #475569; }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; }
  th, td { border: 1px solid #cbd5e1; padding: 5px 6px; text-align: left; vertical-align: top; }
  th { background: #f1f5f9; font-weight: 600; }
  .num { text-align: right; white-space: nowrap; }
  .total td { font-weight: 700; background: #f8fafc; }
  .foot { margin-top: 10px; color: #64748b; font-size: 10px; }
</style></head><body>
<div class="head">${heading}<h1>${escapeHtml(table.title)}</h1>${table.subtitle ? `<p class="sub">${escapeHtml(table.subtitle)}</p>` : ''}</div>
<table><thead><tr>${head}</tr></thead><tbody>${body}${totals}</tbody></table>
${table.generatedLabel ? `<p class="foot">${escapeHtml(table.generatedLabel)}</p>` : ''}
</body></html>`
}
