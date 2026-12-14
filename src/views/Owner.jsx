import { useMemo, useState } from 'react'
import { AlertTriangle, Ban, BarChart3, CalendarRange, Car, ChevronLeft, ChevronRight, ClipboardList, Clock, Gauge, KeyRound, LayoutDashboard, MessageCircle, Pencil, Plus, Search, Undo2, Users, Wallet, Wrench } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input, Label, NativeSelect } from '@/components/ui/input'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { toast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import { BIZ, CATS, STATUS, addDays, carAlerts, carOf, db, earned, fmtD, fmtDT, fmtDays, fmtIC, fmtT, iso, isOverdue, rm, today, useDB, utilisation, waLink } from '@/store'
import { CarPic } from '@/components/CarArt'
import { FileDrop, Logo, Stat } from '@/components/shared'
import { BookingDialog } from '@/components/ops'

const monthKey = (s) => s.slice(0, 7)
const monthStart = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), 1)

function Dashboard({ open, go }) {
  const { bookings, cars } = useDB()
  const t = today(); const ms = monthStart()
  const pending = bookings.filter((b) => b.status === 'pending')
  const out = bookings.filter((b) => b.status === 'ongoing')
  const pickups = bookings.filter((b) => ['confirmed', 'ongoing'].includes(b.status) && b.pickupAt.startsWith(t))
  const returns = bookings.filter((b) => b.status === 'ongoing' && b.returnAt.startsWith(t))
  const overdue = out.filter(isOverdue)
  const month = bookings.filter((b) => monthKey(b.pickupAt) === monthKey(t)).reduce((a, b) => a + earned(b), 0)
  const util = utilisation(cars, bookings, +ms, Date.now())
  const active = cars.filter((c) => c.status === 'active').length
  const todayList = [...pickups.filter((b) => b.status === 'confirmed').map((b) => ['out', b.pickupAt, b]), ...returns.map((b) => ['in', b.returnAt, b])].sort((a, b) => a[1].localeCompare(b[1]))
  const alerts = [
    ...overdue.map((b) => ['danger', `${carOf(b.carId).name} (${carOf(b.carId).plate}) lewat pulang sejak ${fmtT(b.returnAt)}`, () => open(b.id), b.cust.name]),
    ...pending.map((b) => ['warn', `${b.id} tunggu semakan dokumen dan resit`, () => open(b.id), `${carOf(b.carId).name} · ${fmtDT(b.pickupAt)}`]),
    ...bookings.filter((b) => b.q.feeTbc && ['pending', 'confirmed'].includes(b.status)).map((b) => ['warn', `${b.id}: tetapkan caj hantar`, () => open(b.id), b.address]),
    ...bookings.filter((b) => b.depositStatus === 'due').map((b) => [b.ret.refundBy < t ? 'danger' : 'warn', `Pulangkan deposit ${rm(b.ret.refund)} kepada ${b.cust.name.split(' ').slice(0, 2).join(' ')}`, () => open(b.id), `${b.id} · sebelum ${fmtD(b.ret.refundBy)}`]),
    ...cars.flatMap((c) => carAlerts(c).map(([tone, msg]) => [tone, `${c.name} ${c.plate}: ${msg}`, () => go('fleet')])),
  ]
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        <Stat icon={ClipboardList} label="Tunggu semakan" value={pending.length} tone="bg-amber-100 text-amber-700" onClick={() => go('bookings', 'pending')} />
        <Stat icon={KeyRound} label="Keluar hari ini" value={pickups.length} tone="bg-sky-100 text-sky-700" />
        <Stat icon={Undo2} label="Pulang hari ini" value={returns.length} tone="bg-violet-100 text-violet-700" />
        <Stat icon={Car} label="Kereta di luar" value={`${out.length}/${active}`} sub={overdue.length ? `${overdue.length} lewat` : null} tone="bg-red-100 text-red-700" onClick={() => go('bookings', 'ongoing')} />
        <Stat icon={Wallet} label="Hasil bulan ni" value={rm(month)} tone="bg-emerald-100 text-emerald-700" onClick={() => go('reports')} />
        <Stat icon={Gauge} label="Kadar guna bulan ni" value={`${Math.round(util * 100)}%`} tone="bg-slate-100 text-slate-700" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card><div className="border-b p-4"><h2 className="font-bold text-navy">Jadual hari ini</h2><p className="text-xs text-muted-foreground">{fmtD(t, { weekday: 'long', day: 'numeric', month: 'long' })}</p></div>
          <div className="divide-y">{todayList.length ? todayList.map(([k, when, b]) => (
            <button key={k + b.id} onClick={() => open(b.id)} className="flex w-full items-center gap-3 p-4 text-left hover:bg-muted/50">
              <span className={cn('grid size-9 shrink-0 place-items-center rounded-lg', k === 'out' ? 'bg-sky-100 text-sky-700' : 'bg-violet-100 text-violet-700')}>{k === 'out' ? <KeyRound className="size-4" /> : <Undo2 className="size-4" />}</span>
              <span className="min-w-0 flex-1"><b className="block text-sm">{fmtT(when)} · {k === 'out' ? 'Serah' : 'Terima'} {carOf(b.carId).name}</b><span className="block truncate text-xs text-muted-foreground">{b.cust.name} · {carOf(b.carId).plate}</span></span>
              {isOverdue(b) && <Badge variant="danger">Lewat</Badge>}
            </button>)) : <p className="p-6 text-sm text-muted-foreground">Tiada serahan atau pulangan hari ini.</p>}</div>
        </Card>
        <Card><div className="border-b p-4"><h2 className="font-bold text-navy">Perlu tindakan</h2><p className="text-xs text-muted-foreground">{alerts.length} perkara</p></div>
          <div className="max-h-[420px] divide-y overflow-y-auto">{alerts.length ? alerts.map(([tone, msg, fn, sub], i) => (
            <button key={i} onClick={fn} className="flex w-full items-start gap-3 p-4 text-left hover:bg-muted/50">
              <AlertTriangle className={cn('mt-0.5 size-4 shrink-0', tone === 'danger' ? 'text-red-600' : 'text-amber-600')} />
              <span className="text-sm"><span className="font-semibold">{msg}</span>{sub && <span className="block text-xs text-muted-foreground">{sub}</span>}</span>
            </button>)) : <p className="p-6 text-sm text-muted-foreground">Semua beres.</p>}</div>
        </Card>
      </div>
    </div>
  )
}

const FILTERS = [['active', 'Aktif'], ['pending', 'Tunggu semakan'], ['confirmed', 'Confirmed'], ['ongoing', 'Sedang disewa'], ['returned', 'Selesai'], ['cancelled', 'Batal'], ['all', 'Semua']]
function Bookings({ open, filter, setFilter }) {
  const { bookings } = useDB()
  const [q, setQ] = useState(''); const [limit, setLimit] = useState(40)
  const s = q.trim().toLowerCase()
  const list = bookings
    .filter((b) => filter === 'all' || (filter === 'active' ? ['pending', 'confirmed', 'ongoing'].includes(b.status) : b.status === filter))
    .filter((b) => !s || [b.id, b.cust.name, b.cust.phone, b.cust.ic, carOf(b.carId).plate, carOf(b.carId).name].some((x) => x.toLowerCase().includes(s)))
    .sort((a, b) => (['returned', 'cancelled', 'all'].includes(filter) ? b.pickupAt.localeCompare(a.pickupAt) : a.pickupAt.localeCompare(b.pickupAt)))
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-2 border-b p-4">
        <div className="relative mr-auto w-full sm:w-64"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Cari tempahan" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama, no. plat, IC..." className="pl-9" /></div>
        <div className="flex flex-wrap gap-1">{FILTERS.map(([v, l]) => <Button key={v} size="sm" variant={filter === v ? 'default' : 'ghost'} onClick={() => setFilter(v)}>{l}</Button>)}</div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead><tr className="border-b bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
            {['Tempahan', 'Pelanggan', 'Kereta', 'Tempoh', 'Jumlah', 'Status'].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}
          </tr></thead>
          <tbody>
            {list.slice(0, limit).map((b) => { const c = carOf(b.carId); return (
              <tr key={b.id} className="cursor-pointer border-b last:border-0 hover:bg-muted/40" onClick={() => open(b.id)}>
                <td className="px-4 py-3"><p className="font-semibold">{b.id}</p><p className="text-xs text-muted-foreground">{fmtD(b.created)}</p></td>
                <td className="px-4 py-3"><p className="flex items-center gap-1.5 font-semibold">{b.cust.name}{db.blacklisted(b.cust.ic) && <Ban className="size-3.5 text-red-600" aria-label="Senarai hitam" />}</p><p className="text-xs text-muted-foreground">+{b.cust.phone}</p></td>
                <td className="px-4 py-3"><p>{c.name}</p><p className="text-xs text-muted-foreground">{c.plate}</p></td>
                <td className="px-4 py-3"><p>{fmtDT(b.pickupAt)}</p><p className="text-xs text-muted-foreground">hingga {fmtDT(b.returnAt)} · {fmtDays(b.q)}</p></td>
                <td className="px-4 py-3 font-semibold tabular-nums">{rm(b.q.total)}</td>
                <td className="px-4 py-3"><div className="flex flex-col gap-1"><Badge variant={b.status}>{STATUS[b.status]}</Badge>{isOverdue(b) && <Badge variant="danger">Lewat</Badge>}</div></td>
              </tr>) })}
            {!list.length && <tr><td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">Tiada tempahan</td></tr>}
          </tbody>
        </table>
      </div>
      {list.length > limit && <div className="border-t p-3 text-center"><Button variant="ghost" size="sm" onClick={() => setLimit(limit + 40)}>Tunjuk lagi ({list.length - limit})</Button></div>}
    </Card>
  )
}

const BAR = { pending: 'bg-amber-300 text-amber-950', confirmed: 'bg-sky-500 text-white', ongoing: 'bg-violet-600 text-white', returned: 'bg-slate-300 text-slate-700' }
function Timeline({ open }) {
  const { bookings, cars } = useDB()
  const DAYS = 14
  const [start, setStart] = useState(() => addDays(-2))
  const s0 = +new Date(start + 'T00:00'), span = DAYS * 864e5
  const days = Array.from({ length: DAYS }, (_, i) => addDays(i, new Date(start + 'T00:00')))
  const shift = (n) => setStart(addDays(n, new Date(start + 'T00:00')))
  const nowPct = ((Date.now() - s0) / span) * 100
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b p-4">
        <h2 className="mr-auto font-bold text-navy">Jadual kereta</h2>
        <Button size="icon" variant="outline" aria-label="Minggu sebelum" onClick={() => shift(-7)}><ChevronLeft /></Button>
        <Button size="sm" variant="outline" onClick={() => setStart(addDays(-2))}>Hari ini</Button>
        <Button size="icon" variant="outline" aria-label="Minggu depan" onClick={() => shift(7)}><ChevronRight /></Button>
      </div>
      <div className="overflow-x-auto">
        <div className="min-w-[980px]">
          <div className="grid grid-cols-[180px_1fr] border-b bg-muted/50 text-xs">
            <div className="sticky left-0 z-10 bg-muted px-4 py-2 font-semibold text-muted-foreground">Kereta</div>
            <div className="grid" style={{ gridTemplateColumns: `repeat(${DAYS}, 1fr)` }}>
              {days.map((d) => <div key={d} className={cn('border-l px-1 py-2 text-center', d === today() && 'bg-primary/10 font-bold text-primary')}><span className="block uppercase">{fmtD(d, { weekday: 'short' })}</span><span className="text-sm font-bold">{+d.slice(8)}</span></div>)}
            </div>
          </div>
          {cars.map((c) => {
            const list = bookings.filter((b) => b.carId === c.id && b.status !== 'cancelled' && +new Date(b.returnAt) > s0 && +new Date(b.pickupAt) < s0 + span)
            return (
              <div key={c.id} className="grid grid-cols-[180px_1fr] border-b last:border-0">
                <div className="sticky left-0 z-10 border-r bg-white px-4 py-2.5"><p className="truncate text-sm font-semibold">{c.name}</p><p className="text-xs text-muted-foreground">{c.plate}{c.status !== 'active' && <span className="ml-1 text-red-600">· servis</span>}</p></div>
                <div className={cn('relative h-14', c.status !== 'active' && 'bg-[repeating-linear-gradient(135deg,#f1f5f9_0_6px,#fff_6px_12px)]')}>
                  <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${DAYS}, 1fr)` }}>{days.map((d) => <div key={d} className={cn('border-l', d === today() && 'bg-primary/5')} />)}</div>
                  {nowPct > 0 && nowPct < 100 && <div className="absolute inset-y-0 w-0.5 bg-primary" style={{ left: `${nowPct}%` }} />}
                  {list.map((b) => {
                    const l = Math.max(0, (+new Date(b.pickupAt) - s0) / span) * 100
                    const r = Math.min(1, (+new Date(isOverdue(b) ? Date.now() : b.ret?.at || b.returnAt) - s0) / span) * 100
                    return (
                      <button key={b.id} onClick={() => open(b.id)} title={`${b.id} · ${b.cust.name}\n${fmtDT(b.pickupAt)} hingga ${fmtDT(b.returnAt)}`}
                        className={cn('absolute top-2.5 h-9 overflow-hidden rounded-md px-2 text-left text-[11px] leading-tight font-semibold shadow-sm ring-2 ring-white transition hover:brightness-95', BAR[b.status], isOverdue(b) && 'bg-red-600 text-white')}
                        style={{ left: `${l}%`, width: `max(${r - l}%, 6px)` }}>
                        <span className="block truncate">{b.cust.name.split(' ').slice(0, 2).join(' ')}</span><span className="block truncate opacity-80">{b.id}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>
      <div className="flex flex-wrap gap-4 border-t p-4 text-xs text-muted-foreground">
        {[['bg-amber-300', 'Tunggu semakan'], ['bg-sky-500', 'Confirmed'], ['bg-violet-600', 'Sedang disewa'], ['bg-red-600', 'Lewat pulang'], ['bg-slate-300', 'Selesai']].map(([c, l]) => <span key={l} className="flex items-center gap-1.5"><span className={cn('size-2.5 rounded-sm', c)} />{l}</span>)}
        <span className="flex items-center gap-1.5"><span className="h-3 w-0.5 bg-primary" />Sekarang</span>
      </div>
    </Card>
  )
}

const blankCar = { name: '', plate: '', year: new Date().getFullYear(), cat: 'Sedan', body: 'sedan', color: '#cbd5e1', seats: 5, bags: 2, trans: 'Auto', fuel: 'Petrol', daily: 15000, half: 9000, mileage: 0, serviceAt: 10000, roadtax: addDays(365), insurance: addDays(365), status: 'active', note: '' }
const BODY = { Hatchback: 'hatch', Sedan: 'sedan', MPV: 'mpv', SUV: 'suv', Van: 'van' }
function CarDialog({ car, onClose }) {
  const [f, setF] = useState(() => ({ ...car, daily: car.daily / 100, half: car.half / 100 }))
  const up = (p) => setF((x) => ({ ...x, ...p }))
  const save = () => {
    if (!f.name.trim() || !f.plate.trim()) return toast.error('Isi model dan no. plat')
    const c = { ...f, name: f.name.trim(), plate: f.plate.trim().toUpperCase(), daily: Math.round(+f.daily * 100), half: Math.round(+f.half * 100), mileage: +f.mileage, serviceAt: +f.serviceAt, seats: +f.seats, bags: +f.bags, year: +f.year }
    const ok = car.id ? db.updateCar(car.id, c) : db.addCar(c)
    if (!ok) return toast.error('Tak dapat simpan'); toast(car.id ? 'Kereta dikemas kini' : 'Kereta ditambah'); onClose()
  }
  const F = ({ k, l, type = 'text', ...p }) => <div className="space-y-1.5"><Label htmlFor={'c-' + k} className="text-xs text-muted-foreground">{l}</Label><Input id={'c-' + k} type={type} value={f[k]} onChange={(e) => up({ [k]: e.target.value })} {...p} /></div>
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent onClose={onClose} className="sm:max-w-2xl">
        <DialogTitle>{car.id ? `Kemas kini ${car.name}` : 'Tambah kereta'}</DialogTitle>
        <div className="mt-4 grid gap-4 rounded-lg bg-muted/60 p-3 sm:grid-cols-[176px_1fr] sm:items-center">
          <CarPic car={f} className="w-44" photoClass="aspect-[16/10] w-44" />
          <div className="space-y-3">
            <FileDrop id="c-photo" label={f.photo ? 'Gambar kereta' : 'Upload gambar kereta'} hint="Gambar sisi atau depan, latar bersih" value={f.photo} onFile={(img, err) => (img ? up({ photo: img }) : toast.error(err))} />
            {f.photo ? <button type="button" className="text-xs font-semibold text-muted-foreground underline" onClick={() => up({ photo: null })}>Buang gambar, guna lukisan</button>
              : <div className="flex flex-wrap items-center gap-1.5"><span className="mr-1 text-xs text-muted-foreground">Warna lukisan</span>{['#f8fafc', '#cbd5e1', '#64748b', '#1f2937', '#dc2626', '#7f1d1d', '#1d4ed8'].map((c) => <button key={c} type="button" aria-label={`Warna ${c}`} onClick={() => up({ color: c })} className={cn('size-6 rounded-full border-2', f.color === c ? 'border-primary' : 'border-white shadow')} style={{ background: c }} />)}</div>}
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {F({ k: 'name', l: 'Model' })}{F({ k: 'plate', l: 'No. plat' })}{F({ k: 'year', l: 'Tahun', type: 'number' })}
          <div className="space-y-1.5"><Label htmlFor="c-cat" className="text-xs text-muted-foreground">Jenis</Label><NativeSelect id="c-cat" value={f.cat} onChange={(e) => up({ cat: e.target.value, body: BODY[e.target.value] })}>{CATS.map((x) => <option key={x}>{x}</option>)}</NativeSelect></div>
          {F({ k: 'seats', l: 'Tempat duduk', type: 'number' })}{F({ k: 'bags', l: 'Beg', type: 'number' })}
          {F({ k: 'daily', l: 'Harga sehari (RM)', type: 'number', min: 0 })}{F({ k: 'half', l: 'Separuh hari (RM)', type: 'number', min: 0 })}{F({ k: 'mileage', l: 'Mileage (km)', type: 'number' })}
          {F({ k: 'serviceAt', l: 'Servis seterusnya (km)', type: 'number' })}{F({ k: 'roadtax', l: 'Roadtax tamat', type: 'date' })}{F({ k: 'insurance', l: 'Insurans tamat', type: 'date' })}
          <div className="space-y-1.5"><Label htmlFor="c-st" className="text-xs text-muted-foreground">Status</Label><NativeSelect id="c-st" value={f.status} onChange={(e) => up({ status: e.target.value })}><option value="active">Boleh disewa</option><option value="maintenance">Dalam servis</option></NativeSelect></div>
          <div className="sm:col-span-2">{F({ k: 'note', l: 'Nota servis', placeholder: 'Contoh: tukar tayar' })}</div>
        </div>
        <div className="mt-6 flex gap-2"><Button onClick={save}>Simpan</Button><Button variant="ghost" onClick={onClose}>Batal</Button></div>
      </DialogContent>
    </Dialog>
  )
}

function Fleet() {
  const { cars, bookings } = useDB()
  const [edit, setEdit] = useState(null)
  const ms = +monthStart()
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3"><h2 className="mr-auto text-lg font-bold text-navy">{cars.length} kereta · {cars.filter((c) => c.status === 'active').length} boleh disewa</h2><Button onClick={() => setEdit(blankCar)}><Plus />Tambah kereta</Button></div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {cars.map((c) => {
          const al = carAlerts(c); const mine = bookings.filter((b) => b.carId === c.id)
          const u = utilisation([c], mine, ms, Date.now()); const rev = mine.filter((b) => monthKey(b.pickupAt) === monthKey(today())).reduce((a, b) => a + earned(b), 0)
          const now = mine.find((b) => b.status === 'ongoing')
          return (
            <Card key={c.id}><CardContent className="p-5">
              <div className="flex items-start gap-3"><CarPic car={c} className="w-28 shrink-0" photoClass="h-[72px] w-28 shrink-0" />
                <div className="min-w-0 flex-1"><p className="font-bold text-navy">{c.name} <span className="font-medium text-muted-foreground">{c.year}</span></p><p className="text-sm text-muted-foreground">{c.plate} · {rm(c.daily)}/hari</p>
                  <div className="mt-1.5">{c.status !== 'active' ? <Badge variant="danger"><Wrench />Dalam servis</Badge> : now ? <Badge variant="ongoing">Disewa hingga {fmtD(now.returnAt)}</Badge> : <Badge variant="ok">Ada di pejabat</Badge>}</div></div>
                <Button size="icon" variant="ghost" aria-label={`Kemas kini ${c.name} ${c.plate}`} onClick={() => setEdit(c)}><Pencil /></Button></div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-lg bg-muted/60 p-2"><p className="font-bold text-foreground">{c.mileage.toLocaleString('en-MY')}</p><p className="text-muted-foreground">km</p></div>
                <div className="rounded-lg bg-muted/60 p-2"><p className="font-bold text-foreground">{Math.round(u * 100)}%</p><p className="text-muted-foreground">guna bulan ni</p></div>
                <div className="rounded-lg bg-muted/60 p-2"><p className="font-bold text-foreground">{rm(rev)}</p><p className="text-muted-foreground">hasil bulan ni</p></div>
              </div>
              {al.length > 0 && <div className="mt-3 space-y-1">{al.map(([tone, m]) => <p key={m} className={cn('flex items-start gap-1.5 text-xs font-medium', tone === 'danger' ? 'text-red-700' : 'text-amber-800')}><AlertTriangle className="mt-px size-3.5 shrink-0" />{m}</p>)}</div>}
            </CardContent></Card>
          )
        })}
      </div>
      {edit && <CarDialog car={edit} onClose={() => setEdit(null)} />}
    </div>
  )
}

function Customers({ open }) {
  const { bookings, blacklist } = useDB()
  const [q, setQ] = useState('')
  const list = useMemo(() => {
    const m = new Map()
    for (const b of bookings) {
      const k = b.cust.ic; const x = m.get(k) || { ...b.cust, n: 0, spent: 0, last: '', lastId: '' }
      if (b.status !== 'cancelled') { x.n++; x.spent += earned(b) }
      if (b.pickupAt > x.last) { x.last = b.pickupAt; x.lastId = b.id; Object.assign(x, { name: b.cust.name, phone: b.cust.phone }) }
      m.set(k, x)
    }
    return [...m.values()].sort((a, b) => b.spent - a.spent)
  }, [bookings])
  const s = q.trim().toLowerCase()
  const shown = list.filter((c) => !s || [c.name, c.phone, c.ic].some((x) => x.toLowerCase().includes(s)))
  const toggle = (c) => {
    if (blacklist[c.ic]) { if (confirm(`Buang ${c.name} dari senarai hitam?`)) { db.setBlacklist(c.ic, null); toast('Dibuang dari senarai hitam') } return }
    const why = prompt(`Sebab masukkan ${c.name} dalam senarai hitam?`); if (why?.trim()) { db.setBlacklist(c.ic, why.trim()); toast('Dimasukkan dalam senarai hitam') }
  }
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-3 border-b p-4"><h2 className="mr-auto font-bold text-navy">{list.length} pelanggan</h2>
        <div className="relative w-full sm:w-64"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Cari pelanggan" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama, telefon, IC" className="pl-9" /></div></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-sm">
        <thead><tr className="border-b bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">{['Pelanggan', 'IC', 'Sewa', 'Jumlah belanja', 'Terakhir', ''].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
        <tbody>{shown.map((c) => (
          <tr key={c.ic} className="border-b last:border-0">
            <td className="px-4 py-3"><p className="font-semibold">{c.name}</p><p className="text-xs text-muted-foreground">+{c.phone}</p>{blacklist[c.ic] && <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-red-700"><Ban className="size-3" />{blacklist[c.ic]}</p>}</td>
            <td className="px-4 py-3 text-muted-foreground">{fmtIC(c.ic)}</td>
            <td className="px-4 py-3 tabular-nums">{c.n}</td>
            <td className="px-4 py-3 font-semibold tabular-nums">{rm(c.spent)}</td>
            <td className="px-4 py-3"><button className="text-primary hover:underline" onClick={() => open(c.lastId)}>{c.lastId}</button><p className="text-xs text-muted-foreground">{fmtD(c.last)}</p></td>
            <td className="px-4 py-3"><div className="flex justify-end gap-1.5"><Button size="sm" variant="whatsapp" href={waLink(c.phone, `Salam ${c.name.split(' ')[0]}, ni ${BIZ.name}.`)} target="_blank" rel="noopener" aria-label={`WhatsApp ${c.name}`}><MessageCircle /></Button>
              <Button size="sm" variant={blacklist[c.ic] ? 'outline' : 'ghost'} className={blacklist[c.ic] ? '' : 'text-destructive'} onClick={() => toggle(c)}><Ban />{blacklist[c.ic] ? 'Buang' : 'Senarai hitam'}</Button></div></td>
          </tr>))}</tbody>
      </table></div>
    </Card>
  )
}

function Reports() {
  const { bookings, cars } = useDB()
  const [hover, setHover] = useState(null)
  const months = Array.from({ length: 6 }, (_, i) => { const d = monthStart(); d.setMonth(d.getMonth() - 5 + i); return iso(d).slice(0, 7) })
  const data = months.map((m) => { const L = bookings.filter((b) => monthKey(b.pickupAt) === m && earned(b) > 0); return { m, v: L.reduce((a, b) => a + earned(b), 0), n: L.length } })
  // Axis: 3 even steps, each a round number of ringgit.
  const rough = Math.max(...data.map((d) => d.v), 300) / 100 / 3; const mag = Math.pow(10, Math.floor(Math.log10(rough)))
  const top = Math.ceil(rough / mag) * mag * 3 * 100; const ticks = [0, 1, 2, 3].map((i) => (top / 3) * i)
  const H = 224; const y = (v) => 32 + (v / top) * H
  const cur = monthKey(today()); const ms = +monthStart()
  const thisM = bookings.filter((b) => monthKey(b.pickupAt) === cur && earned(b) > 0)
  const byCar = cars.map((c) => { const L = thisM.filter((b) => b.carId === c.id); return { c, v: L.reduce((a, b) => a + earned(b), 0), n: L.length, u: utilisation([c], bookings.filter((b) => b.carId === c.id), ms, Date.now()) } }).sort((a, b) => b.v - a.v)
  const carMax = Math.max(...byCar.map((x) => x.v), 1)
  const total = thisM.reduce((a, b) => a + earned(b), 0)
  const avgDays = thisM.length ? thisM.reduce((a, b) => a + b.q.days, 0) / thisM.length : 0
  const students = thisM.length ? thisM.filter((b) => b.cust.student).length / thisM.length : 0
  const mLabel = (m, o = { month: 'short' }) => new Date(m + '-01T00:00').toLocaleDateString('ms-MY', o)
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat icon={Wallet} label={`Hasil ${mLabel(cur, { month: 'long' })}`} value={rm(total)} tone="bg-emerald-100 text-emerald-700" />
        <Stat icon={ClipboardList} label="Tempahan bulan ni" value={thisM.length} tone="bg-sky-100 text-sky-700" />
        <Stat icon={Clock} label="Purata hari sewa" value={avgDays.toFixed(1)} tone="bg-violet-100 text-violet-700" />
        <Stat icon={Users} label="Tempahan pelajar" value={`${Math.round(students * 100)}%`} tone="bg-amber-100 text-amber-700" />
      </div>
      <Card><CardContent>
        <h2 className="font-bold text-navy">Hasil 6 bulan</h2><p className="text-xs text-muted-foreground">Ikut bulan ambil kereta, termasuk caj tambahan. Bulan ni dikira setakat hari ini.</p>
        <div className="relative mt-6 h-64" onMouseLeave={() => setHover(null)}>
          {ticks.map((t) => <div key={t} className="absolute inset-x-0 flex translate-y-1/2 items-center" style={{ bottom: y(t) }}><span className="w-12 pr-2 text-right text-[11px] text-muted-foreground tabular-nums">{t ? `RM${(t / 100000).toLocaleString('en-MY', { maximumFractionDigits: 1 })}k` : '0'}</span><span className="h-px flex-1 bg-border" /></div>)}
          <div className="absolute inset-y-0 right-0 left-14 grid grid-cols-6 gap-3 pl-2">
            {data.map((d, i) => (
              <div key={d.m} className="relative flex h-full flex-col justify-end" onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0} aria-label={`${mLabel(d.m, { month: 'long' })}: ${rm(d.v)}, ${d.n} tempahan`}>
                <div className="mx-auto flex w-full max-w-14 flex-col justify-end" style={{ height: H }}>
                  <div className={cn('rounded-t-[4px] transition-colors', d.m === cur ? 'bg-primary' : hover === i ? 'bg-navy' : 'bg-navy/80')} style={{ height: `${(d.v / top) * 100}%` }} />
                </div>
                <span className={cn('mt-2 h-6 shrink-0 text-center text-xs', d.m === cur ? 'font-bold text-foreground' : 'text-muted-foreground')}>{mLabel(d.m)}</span>
                {hover === i && <div className="pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 rounded-lg border bg-white px-3 py-2 text-xs whitespace-nowrap shadow-lg" style={{ bottom: y(d.v) + 8 }}><b className="block text-sm">{rm(d.v)}</b><span className="text-muted-foreground">{mLabel(d.m, { month: 'long', year: 'numeric' })} · {d.n} tempahan</span></div>}
              </div>
            ))}
          </div>
        </div>
      </CardContent></Card>
      <Card>
        <div className="border-b p-4"><h2 className="font-bold text-navy">Prestasi kereta bulan ni</h2></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-sm">
          <thead><tr className="border-b bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">{['Kereta', 'Hasil', '', 'Tempahan', 'Kadar guna setakat hari ini'].map((h, i) => <th key={i} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody>{byCar.map(({ c, v, n, u }) => (
            <tr key={c.id} className="border-b last:border-0">
              <td className="px-4 py-2.5"><p className="font-semibold">{c.name}</p><p className="text-xs text-muted-foreground">{c.plate}</p></td>
              <td className="px-4 py-2.5 font-semibold tabular-nums">{rm(v)}</td>
              <td className="w-1/3 px-4 py-2.5"><div className="h-2 rounded-r-[4px] bg-navy/80" style={{ width: `${(v / carMax) * 100}%` }} /></td>
              <td className="px-4 py-2.5 tabular-nums">{n}</td>
              <td className="px-4 py-2.5 tabular-nums">{Math.round(u * 100)}%</td>
            </tr>))}</tbody>
        </table></div>
      </Card>
    </div>
  )
}

export default function Owner() {
  const { bookings } = useDB()
  const [tab, setTab] = useState('dash'); const [filter, setFilter] = useState('active')
  const [openId, setOpenId] = useState(null)
  const go = (t, f) => { setTab(t); if (f) setFilter(f); scrollTo(0, 0) }
  const pending = bookings.filter((b) => b.status === 'pending').length
  const late = bookings.filter(isOverdue).length
  const nav = [['dash', LayoutDashboard, 'Papan utama', late], ['bookings', ClipboardList, 'Tempahan', pending], ['timeline', CalendarRange, 'Jadual'], ['fleet', Car, 'Kereta'], ['customers', Users, 'Pelanggan'], ['reports', BarChart3, 'Laporan']]
  return (
    <div className="min-h-[calc(100vh-44px)] bg-muted/40">
      <header className="sticky top-[44px] z-30 border-b bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-5"><Logo /><Badge variant="secondary" className="hidden sm:inline-flex">Panel owner</Badge></div>
        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-5">
          {nav.map(([v, I, l, n]) => (
            <button key={v} onClick={() => go(v)} className={cn('flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-semibold whitespace-nowrap', tab === v ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground')}>
              <I className="size-4" />{l}{n > 0 && <span className={cn('rounded-full px-1.5 text-[11px] text-white', v === 'dash' ? 'bg-red-600' : 'bg-amber-500')}>{n}</span>}
            </button>
          ))}
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-5 py-6">
        {tab === 'dash' && <Dashboard open={setOpenId} go={go} />}
        {tab === 'bookings' && <Bookings open={setOpenId} filter={filter} setFilter={setFilter} />}
        {tab === 'timeline' && <Timeline open={setOpenId} />}
        {tab === 'fleet' && <Fleet />}
        {tab === 'customers' && <Customers open={setOpenId} />}
        {tab === 'reports' && <Reports />}
      </main>
      {openId && <BookingDialog id={openId} onClose={() => setOpenId(null)} />}
    </div>
  )
}
