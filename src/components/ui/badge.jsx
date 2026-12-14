import { cva } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva('inline-flex items-center justify-center rounded-md border px-2 py-0.5 text-xs font-semibold w-fit whitespace-nowrap gap-1 [&_svg]:size-3', {
  variants: {
    variant: {
      default: 'border-transparent bg-primary text-primary-foreground',
      secondary: 'border-transparent bg-secondary text-secondary-foreground',
      outline: 'text-foreground',
      pending: 'border-amber-200 bg-amber-50 text-amber-800',
      confirmed: 'border-sky-200 bg-sky-50 text-sky-800',
      ongoing: 'border-violet-200 bg-violet-50 text-violet-800',
      returned: 'border-emerald-200 bg-emerald-50 text-emerald-800',
      cancelled: 'border-slate-200 bg-slate-50 text-slate-500',
      warn: 'border-amber-200 bg-amber-50 text-amber-800',
      danger: 'border-red-200 bg-red-50 text-red-700',
      ok: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    },
  },
  defaultVariants: { variant: 'default' },
})

export function Badge({ className, variant, ...p }) { return <span className={cn(badgeVariants({ variant }), className)} {...p} /> }
