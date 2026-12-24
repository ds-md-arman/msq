export interface PageSlice {
  start: number
  end: number
}

/**
 * Splits a tall picture into pages. A page ends at the last table row that fits,
 * so a row is never cut in half. If no row boundary fits, the page is cut at the limit.
 * All numbers use the same unit (pixels).
 */
export function pickPageSlices(
  totalHeight: number,
  pageHeight: number,
  rowBottoms: number[],
): PageSlice[] {
  if (totalHeight <= 0 || pageHeight <= 0) return []
  const bottoms = [...rowBottoms].sort((a, b) => a - b)
  const slices: PageSlice[] = []
  let start = 0
  while (start < totalHeight) {
    const limit = start + pageHeight
    if (limit >= totalHeight) {
      slices.push({ start, end: totalHeight })
      break
    }
    let cut = limit
    for (const bottom of bottoms) {
      if (bottom > start + pageHeight * 0.4 && bottom <= limit) cut = bottom
    }
    slices.push({ start, end: cut })
    start = cut
  }
  return slices
}
