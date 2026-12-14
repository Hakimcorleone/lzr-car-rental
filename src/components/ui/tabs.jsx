import { cn } from '@/lib/utils'

export function Tabs({ value, onValueChange, items, className }) {
  return (
    <div className={cn('inline-flex h-10 items-center rounded-lg bg-muted p-1 text-muted-foreground', className)}>
      {items.map(([v, label]) => (
        <button key={v} onClick={() => onValueChange(v)} className={cn('inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-semibold transition-all [&_svg]:size-4', value === v ? 'bg-background text-foreground shadow-sm' : 'hover:text-foreground')}>{label}</button>
      ))}
    </div>
  )
}
