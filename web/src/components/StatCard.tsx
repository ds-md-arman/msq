import type { LucideIcon } from 'lucide-react'

interface StatCardProps {
  label: string
  value: string
  icon?: LucideIcon
}

/** Small summary tile. Three of them fit side by side on a phone. */
export function StatCard({ label, value, icon: Icon }: StatCardProps) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm">
      <div className="flex items-start justify-between gap-1">
        <p className="text-xs font-medium leading-tight text-slate-500">{label}</p>
        {Icon ? <Icon className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" /> : null}
      </div>
      <p className="mt-1 truncate text-base font-semibold tracking-tight text-slate-900 sm:text-lg">
        {value}
      </p>
    </div>
  )
}
