import { useEffect } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Dialog({ open, onOpenChange, children }) {
  useEffect(() => {
    if (!open) return
    const k = (e) => e.key === 'Escape' && onOpenChange(false)
    document.addEventListener('keydown', k)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = '' }
  }, [open, onOpenChange])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" onClick={() => onOpenChange(false)} />
      {children}
    </div>
  )
}
export function DialogContent({ className, children, onClose }) {
  return (
    <div role="dialog" className={cn('relative z-10 w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-xl border bg-card p-6 shadow-xl', className)}>
      {onClose && <button onClick={onClose} className="no-print absolute right-4 top-4 rounded-md p-1 text-muted-foreground hover:bg-muted" aria-label="Tutup"><X className="size-4" /></button>}
      {children}
    </div>
  )
}
export function DialogTitle({ className, ...p }) { return <h2 className={cn('text-lg font-bold', className)} {...p} /> }
export function DialogDescription({ className, ...p }) { return <p className={cn('text-sm text-muted-foreground', className)} {...p} /> }
