export function formatMoney(value: number, language: string): string {
  const locale = language.startsWith('bn') ? 'bn-BD' : 'en-BD'
  return `৳ ${new Intl.NumberFormat(locale, {
    maximumFractionDigits: 2,
  }).format(value)}`
}
