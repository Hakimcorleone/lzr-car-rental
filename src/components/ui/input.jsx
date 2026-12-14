import { cn } from '@/lib/utils'

export function Input({ className, type, ...p }) {
  return <input type={type} className={cn('flex h-10 w-full min-w-0 rounded-md border border-input bg-white px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:opacity-50 file:mr-3 file:rounded file:border-0 file:bg-secondary file:px-2 file:py-1 file:text-xs file:font-semibold', className)} {...p} />
}
export function Textarea({ className, ...p }) {
  return <textarea className={cn('flex min-h-16 w-full rounded-md border border-input bg-white px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40', className)} {...p} />
}
export function NativeSelect({ className, ...p }) {
  return <select className={cn('flex h-10 w-full rounded-md border border-input bg-white px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40', className)} {...p} />
}
export function Label({ className, ...p }) { return <label className={cn('flex items-center gap-2 text-sm font-semibold leading-none select-none', className)} {...p} /> }
export function Separator({ className, ...p }) { return <div className={cn('bg-border h-px w-full', className)} {...p} /> }
