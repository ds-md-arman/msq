export interface UnpaidDueInput {
  familyId: string
  houseId: string
  areaId: string
  balance: number
}

export interface UnpaidFamily {
  familyId: string
  houseId: string
  areaId: string
  owed: number
  dueCount: number
}

export function groupUnpaidByFamily(dues: UnpaidDueInput[]): UnpaidFamily[] {
  const byFamily = new Map<string, UnpaidFamily>()
  for (const due of dues) {
    if (due.balance <= 0) continue
    const existing = byFamily.get(due.familyId)
    if (existing) {
      existing.owed = Math.round((existing.owed + due.balance) * 100) / 100
      existing.dueCount += 1
    } else {
      byFamily.set(due.familyId, {
        familyId: due.familyId,
        houseId: due.houseId,
        areaId: due.areaId,
        owed: due.balance,
        dueCount: 1,
      })
    }
  }
  return [...byFamily.values()].sort((a, b) => b.owed - a.owed)
}

export function normalizePhone(raw: string | undefined): string | null {
  if (!raw) return null
  const digits = raw.replace(/\D/g, '')
  if (digits.startsWith('880') && digits.length === 13) return digits
  if (digits.startsWith('01') && digits.length === 11) return `88${digits}`
  if (digits.length >= 8 && digits.length <= 15 && !digits.startsWith('0')) return digits
  return null
}

export function whatsappLink(raw: string | undefined, text: string): string | null {
  const phone = normalizePhone(raw)
  return phone ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}` : null
}

export function telLink(raw: string | undefined): string | null {
  const phone = normalizePhone(raw)
  return phone ? `tel:+${phone}` : null
}
