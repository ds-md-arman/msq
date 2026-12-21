import type { HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

type AlertTone = 'info' | 'success' | 'error'

interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  tone?: AlertTone
}

const tones: Record<AlertTone, string> = {
  info: 'bg-slate-50 text-slate-700 ring-slate-200',
  success: 'bg-brand-50 text-brand-800 ring-brand-200',
  error: 'bg-red-50 text-red-700 ring-red-200',
}

export function Alert({ tone = 'info', className, ...props }: AlertProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'rounded-lg px-3 py-2 text-sm ring-1 ring-inset',
        tones[tone],
        className,
      )}
      {...props}
    />
  )
}
