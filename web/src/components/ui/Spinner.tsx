import { LoaderCircle } from 'lucide-react'
import { cn } from '../../lib/utils'

export function Spinner({ className }: { className?: string }) {
  return (
    <LoaderCircle
      className={cn('h-6 w-6 animate-spin text-brand-600', className)}
      aria-hidden="true"
    />
  )
}
