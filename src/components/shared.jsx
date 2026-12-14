import { CheckCircle2, Upload } from 'lucide-react'
import { cn } from '@/lib/utils'
import { FUEL, rm } from '@/store'

export function Logo({ className, light }) {
  return (
    <a href="#top" className={cn('flex items-center gap-2.5', className)}>
      <span className="grid h-9 w-12 place-items-center rounded-lg bg-primary text-[15px] font-black italic tracking-tight text-white">LZR</span>
      <span className="leading-tight"><span className={cn('block text-[16px] font-extrabold tracking-tight', light ? 'text-white' : 'text-navy')}>LZR</span><span className={cn('block text-[10px] font-bold uppercase tracking-[.16em]', light ? 'text-white/60' : 'text-muted-foreground')}>Car Rental</span></span>
    </a>
  )
}

// Shrink a photo to fit browser storage: phone photos are often 3-5MB.
export const shrink = (f, max = 1200, q = 0.72) => new Promise((ok, no) => {
  const img = new Image()
  img.onload = () => {
    const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas')
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
    URL.revokeObjectURL(img.src); ok(c.toDataURL('image/jpeg', q))
  }
  img.onerror = no; img.src = URL.createObjectURL(f)
})

export function FileDrop({ id, label, hint, value, onFile, onDemo, className }) {
  const pickFile = async (e) => {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return
    if (!f.type.startsWith('image/')) return onFile(null, 'Sila upload gambar (JPG atau PNG)')
    try { onFile(await shrink(f)) } catch { onFile(null, 'Gambar tak dapat dibaca, cuba gambar lain') }
  }
  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={id} className={cn('flex cursor-pointer items-center gap-3 rounded-lg border border-dashed p-3 transition hover:bg-muted', value && 'border-emerald-300 bg-emerald-50')}>
        {value ? <img src={value} alt="" className="h-12 w-16 shrink-0 rounded border bg-white object-cover" /> : <span className="grid h-12 w-16 shrink-0 place-items-center rounded border bg-white"><Upload className="size-5 text-muted-foreground" /></span>}
        <span className="min-w-0 text-sm"><b className="flex items-center gap-1.5">{value && <CheckCircle2 className="size-4 text-emerald-600" />}{label}</b><span className="block text-xs text-muted-foreground">{value ? 'Tekan untuk tukar' : hint}</span></span>
        <input id={id} type="file" accept="image/*" className="sr-only" onChange={pickFile} />
      </label>
      {onDemo && !value && <button type="button" className="text-xs font-semibold text-primary hover:underline" onClick={onDemo}>Demo: guna contoh</button>}
    </div>
  )
}

export function PriceLines({ q, className }) {
  return (
    <div className={cn('space-y-1.5 text-sm', className)}>
      <Row l={`Sewa ${q.days} hari × ${rm(q.daily)}`} v={rm(q.rental)} />
      {q.longOff > 0 && <Row l={`Diskaun sewa panjang ${q.longPct}%`} v={'−' + rm(q.longOff)} good />}
      {q.promoOff > 0 && <Row l={q.promoLabel} v={'−' + rm(q.promoOff)} good />}
      {q.extras.map((x) => <Row key={x.id} l={x.name} v={rm(x.amount)} muted />)}
      {q.fees.map((x) => <Row key={x.name} l={x.name} v={rm(x.amount)} muted />)}
    </div>
  )
}
function Row({ l, v, good, muted }) {
  return <div className={cn('flex justify-between gap-4', muted && 'text-muted-foreground', good && 'text-emerald-700')}><span>{l}</span><span className="shrink-0 font-semibold tabular-nums">{v}</span></div>
}

export function FuelPicker({ value, onChange, id }) {
  return (
    <div id={id} role="radiogroup" aria-label="Paras minyak" className="space-y-1.5">
      <div className="flex gap-1">
        {FUEL.slice(1).map((_, i) => (
          <button type="button" key={i} role="radio" aria-checked={value === i + 1} aria-label={FUEL[i + 1]} onClick={() => onChange(i + 1)}
            className={cn('h-7 flex-1 rounded-sm border', i < value ? (value <= 2 ? 'border-red-400 bg-red-400' : 'border-emerald-500 bg-emerald-500') : 'bg-white hover:bg-muted')} />
        ))}
      </div>
      <div className="flex justify-between text-xs text-muted-foreground"><button type="button" onClick={() => onChange(0)} className="hover:text-foreground">Kosong</button><b className="text-foreground">{FUEL[value]}</b><span>Penuh</span></div>
    </div>
  )
}

export function Stat({ icon: I, label, value, sub, tone, onClick }) {
  const C = onClick ? 'button' : 'div'
  return (
    <C onClick={onClick} className={cn('flex items-center gap-4 rounded-xl border bg-card p-4 text-left shadow-sm sm:p-5', onClick && 'transition hover:border-primary/40 hover:shadow')}>
      <span className={cn('grid size-11 shrink-0 place-items-center rounded-lg', tone)}><I className="size-5" /></span>
      <div className="min-w-0"><p className="truncate text-2xl font-extrabold text-navy tabular-nums">{value}</p><p className="text-xs font-medium text-muted-foreground">{label}</p>{sub && <p className="text-[11px] text-muted-foreground">{sub}</p>}</div>
    </C>
  )
}
