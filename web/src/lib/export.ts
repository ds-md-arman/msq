export function downloadBlob(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function csvCell(value: unknown): string {
  const s = value == null ? '' : String(value)
  if (/[",\n]/.test(s)) return `"${s.replaceAll('"', '""')}"`
  return s
}

export function toCsv(rows: Record<string, unknown>[], columns: string[]): string {
  const header = columns.map(csvCell).join(',')
  const body = rows.map((row) => columns.map((c) => csvCell(row[c])).join(','))
  return [header, ...body].join('\n')
}

export function downloadCsv(filename: string, rows: Record<string, unknown>[], columns: string[]) {
  downloadBlob(filename, toCsv(rows, columns), 'text/csv;charset=utf-8')
}

export function downloadJson(filename: string, data: unknown) {
  downloadBlob(filename, JSON.stringify(data, null, 2), 'application/json')
}
