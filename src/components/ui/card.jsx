import { cn } from '@/lib/utils'

export function Card({ className, ...p }) { return <div data-slot="card" className={cn('bg-card text-card-foreground rounded-xl border shadow-sm', className)} {...p} /> }
export function CardHeader({ className, ...p }) { return <div className={cn('flex flex-col gap-1.5 p-6 pb-0', className)} {...p} /> }
export function CardTitle({ className, ...p }) { return <div className={cn('leading-none font-bold', className)} {...p} /> }
export function CardDescription({ className, ...p }) { return <div className={cn('text-muted-foreground text-sm', className)} {...p} /> }
export function CardContent({ className, ...p }) { return <div className={cn('p-6', className)} {...p} /> }
export function CardFooter({ className, ...p }) { return <div className={cn('flex items-center p-6 pt-0', className)} {...p} /> }
