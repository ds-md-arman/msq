import { saveOrShareFile } from './file-save'

// Excel needs this marker to show Bangla text in a CSV correctly.
const UTF8_BOM = '\uFEFF'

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

export async function downloadCsv(
  filename: string,
  rows: Record<string, unknown>[],
  columns: string[],
): Promise<void> {
  const blob = new Blob([UTF8_BOM + toCsv(rows, columns)], { type: 'text/csv;charset=utf-8' })
  await saveOrShareFile(blob, filename, filename)
}

export async function downloadJson(filename: string, data: unknown): Promise<void> {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  await saveOrShareFile(blob, filename, filename)
}
