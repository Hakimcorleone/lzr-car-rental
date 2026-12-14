import { useState } from 'react'
import { AlertTriangle, KeyRound, MapPin, MessageCircle, Navigation, Undo2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { NativeSelect } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { addDays, carOf, fmtD, fmtT, isOverdue, mapsLink, messages, today, useDB, waLink, where } from '@/store'
import { Logo } from '@/components/shared'
import { CarPic } from '@/components/CarArt'
import { BookingDialog, STAFF } from '@/components/ops'

function Job({ kind, b, open }) {
  const c = carOf(b.carId); const m = messages(b)
  const when = kind === 'out' ? b.pickupAt : b.returnAt; const place = kind === 'out' ? b.pickupLoc : b.returnLoc
  const late = isOverdue(b)
  return (
    <Card className={cn(late && 'border-red-300')}><CardContent className="p-4">
      <div className="flex items-start gap-3">
        <CarPic car={c} className="w-20 shrink-0" photoClass="h-14 w-20 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className={cn('text-xs font-bold uppercase tracking-wide', late ? 'text-red-600' : kind === 'out' ? 'text-sky-700' : 'text-violet-700')}>{fmtT(when)} · {kind === 'out' ? 'Serah' : 'Terima'}{late && ' · lewat'}</p>
          <p className="truncate font-bold text-navy">{c.name} · {c.plate}</p>
          <p className="truncate text-sm text-muted-foreground">{b.cust.name}</p>
        </div>
      </div>
      <p className="mt-3 flex items-start gap-2 text-sm"><MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />{where(b, place)}</p>
      {b.notes && <p className="mt-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">Nota: {b.notes}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" onClick={() => open(b.id)}>{kind === 'out' ? <><KeyRound />Serah kereta</> : <><Undo2 />Terima pulang</>}</Button>
        <Button size="sm" variant="whatsapp" href={waLink(b.cust.phone, kind === 'out' ? m.remind : late ? m.late : m.returnRemind)} target="_blank" rel="noopener"><MessageCircle />WhatsApp</Button>
        {place === 'delivery' && <Button size="sm" variant="outline" href={mapsLink(b.address)} target="_blank" rel="noopener"><Navigation />Maps</Button>}
      </div>
    </CardContent></Card>
  )
}

export default function Staff() {
  const { bookings } = useDB()
  const [me, setMe] = useState(() => localStorage.getItem('lzr-staff') || STAFF[0])
  const [day, setDay] = useState(0)
  const [openId, setOpenId] = useState(null)
  const d = day === 0 ? today() : addDays(day)
  const overdue = bookings.filter(isOverdue)
  const outs = bookings.filter((b) => b.status === 'confirmed' && b.pickupAt.startsWith(d)).sort((a, b) => a.pickupAt.localeCompare(b.pickupAt))
  const ins = bookings.filter((b) => b.status === 'ongoing' && b.returnAt.startsWith(d) && !isOverdue(b)).sort((a, b) => a.returnAt.localeCompare(b.returnAt))
  const jobs = [...outs.map((b) => ['out', b.pickupAt, b]), ...ins.map((b) => ['in', b.returnAt, b])].sort((a, b) => a[1].localeCompare(b[1]))
  return (
    <div className="min-h-[calc(100vh-44px)] bg-muted/40">
      <header className="sticky top-[44px] z-30 border-b bg-white">
        <div className="mx-auto flex h-16 max-w-xl items-center gap-3 px-5"><Logo /><Badge variant="secondary" className="ml-auto">Staf kaunter</Badge></div>
      </header>
      <main className="mx-auto max-w-xl space-y-4 px-5 py-6">
        <div className="flex items-end gap-3">
          <div className="mr-auto"><h1 className="text-2xl font-extrabold text-navy">Salam, {me}</h1><p className="text-sm text-muted-foreground">{outs.length} serahan · {ins.length} pulangan {day === 0 ? 'hari ini' : 'esok'}{overdue.length > 0 && ` · ${overdue.length} lewat`}</p></div>
          <NativeSelect aria-label="Nama staf" value={me} onChange={(e) => { setMe(e.target.value); localStorage.setItem('lzr-staff', e.target.value) }} className="w-auto">{STAFF.map((s) => <option key={s}>{s}</option>)}</NativeSelect>
        </div>
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
          {[[0, `Hari ini · ${fmtD(today())}`], [1, `Esok · ${fmtD(addDays(1))}`]].map(([v, l]) => <button key={v} onClick={() => setDay(v)} className={cn('rounded-md py-2 text-sm font-semibold', day === v ? 'bg-white shadow-sm' : 'text-muted-foreground')}>{l}</button>)}
        </div>
        {overdue.length > 0 && <div className="space-y-3"><p className="flex items-center gap-2 text-sm font-bold text-red-700"><AlertTriangle className="size-4" />Lewat pulang</p>{overdue.map((b) => <Job key={b.id} kind="in" b={b} open={setOpenId} />)}</div>}
        {jobs.length ? jobs.map(([k, , b]) => <Job key={k + b.id} kind={k} b={b} open={setOpenId} />) : <p className="py-10 text-center text-muted-foreground">Tiada serahan atau pulangan {day === 0 ? 'hari ini' : 'esok'}.</p>}
        <p className="pt-2 text-center text-xs text-muted-foreground">Staf nampak tugasan serah dan terima. Laporan, pelanggan dan harga kereta diurus oleh owner.</p>
      </main>
      {openId && <BookingDialog id={openId} staff={me} onClose={() => setOpenId(null)} />}
    </div>
  )
}
