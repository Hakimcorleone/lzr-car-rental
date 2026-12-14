import { useState } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, Ban, Car, Check, FileText, KeyRound, MapPin, MessageCircle, Printer, Undo2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input, Label, NativeSelect, Separator, Textarea } from '@/components/ui/input'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { toast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import { BIZ, FUEL, STATUS, addonOf, ageFromIC, carOf, db, fmtD, fmtDT, fmtIC, isOverdue, lateCharge, loc, mapsLink, messages, nowDT, rm, useDB, waLink } from '@/store'
import { FileDrop, FuelPicker, PriceLines } from './shared'

export const STAFF = ['Azlan', 'Shah', 'Owner']
const where = (b, id) => (id === 'delivery' ? b.address : loc(id).name)

export function BookingDialog({ id, onClose, staff }) {
  const { bookings } = useDB()
  const b = bookings.find((x) => x.id === id)
  const [panel, setPanel] = useState(null) // 'handover' | 'return' | 'agreement'
  if (!b) return null
  const c = carOf(b.carId); const m = messages(b)
  const age = ageFromIC(b.cust.ic, new Date(b.pickupAt))
  const black = db.blacklisted(b.cust.ic)
  const clash = ['pending', 'confirmed'].includes(b.status) ? db.conflicts(b.carId, b.pickupAt, b.returnAt, b.id) : []
  const licenceBad = b.cust.licenceExp < b.returnAt.slice(0, 10)
  const act = (patch, msg) => { if (db.update(b.id, patch)) toast(msg); else toast('Storan browser penuh') }

  if (panel === 'agreement') return <Agreement b={b} onClose={() => setPanel(null)} />
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent onClose={onClose} className="sm:max-w-2xl">
        <div className="flex flex-wrap items-center gap-2 pr-8"><DialogTitle>{b.id}</DialogTitle><Badge variant={b.status}>{STATUS[b.status]}</Badge>{isOverdue(b) && <Badge variant="danger">Lewat pulang</Badge>}</div>
        <DialogDescription className="mt-1">{c.name} · {c.plate} · ditempah {fmtDT(b.created)}</DialogDescription>

        {black && <Alert tone="danger" icon={Ban}>Pelanggan ni dalam senarai hitam: {black}</Alert>}
        {clash.length > 0 && <Alert tone="danger" icon={AlertTriangle}>Bertindih dengan {clash.map((x) => x.id).join(', ')} untuk kereta yang sama. Tukar tarikh atau batal salah satu.</Alert>}
        {age !== null && age < BIZ.minAge && <Alert tone="warn" icon={AlertTriangle}>Umur pemandu {age} tahun, bawah had {BIZ.minAge} tahun.</Alert>}
        {licenceBad && <Alert tone="warn" icon={AlertTriangle}>Lesen tamat {fmtD(b.cust.licenceExp, { day: 'numeric', month: 'short', year: 'numeric' })}, sebelum tarikh pulang.</Alert>}

        <div className="mt-5 grid gap-x-4 gap-y-2.5 text-sm sm:grid-cols-[120px_1fr]">
          <K>Pelanggan</K><span><b>{b.cust.name}</b><span className="block text-muted-foreground">IC {fmtIC(b.cust.ic)}{age !== null && ` · ${age} tahun`}</span><a className="text-primary hover:underline" href={waLink(b.cust.phone, `Salam ${b.cust.name.split(' ')[0]}, ni ${BIZ.name}.`)} target="_blank" rel="noopener">+{b.cust.phone}</a>{b.cust.email && <span className="text-muted-foreground"> · {b.cust.email}</span>}</span>
          <K>Lesen</K><span>{b.cust.licence} · tamat {fmtD(b.cust.licenceExp, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
          <K>Ambil</K><span><b>{fmtDT(b.pickupAt)}</b><span className="block text-muted-foreground">{where(b, b.pickupLoc)} {b.pickupLoc === 'delivery' && <a className="text-primary hover:underline" href={mapsLink(b.address)} target="_blank" rel="noopener">Maps</a>}</span></span>
          <K>Pulang</K><span><b>{fmtDT(b.returnAt)}</b><span className="block text-muted-foreground">{where(b, b.returnLoc)}</span></span>
          {b.addons.length > 0 && <><K>Tambahan</K><span>{b.addons.map((a) => addonOf(a).name).join(', ')}</span></>}
          {b.notes && <><K>Nota</K><span className="rounded-md bg-amber-50 px-2 py-1 text-amber-900">{b.notes}</span></>}
          <K>Bayaran</K>
          <div className="rounded-lg border p-3">
            <PriceLines q={b.q} />
            <Separator className="my-2" />
            <div className="flex justify-between font-bold"><span>Jumlah sewa (dibayar)</span><span>{rm(b.q.total)}</span></div>
            <div className="mt-1 flex justify-between text-muted-foreground"><span>Deposit keselamatan</span><span>{rm(b.q.deposit)} · {{ none: 'belum diterima', held: 'dipegang', refunded: 'dipulangkan', partial: 'dipotong sebahagian' }[b.depositStatus]}</span></div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3">
          {[['Resit bayaran', b.receipt], ['IC', b.docs.ic], ['Lesen', b.docs.licence]].map(([l, src]) => (
            <figure key={l}><figcaption className="mb-1 text-xs font-semibold text-muted-foreground">{l}</figcaption>{src ? <img src={src} alt={`${l} ${b.id}`} className="h-28 w-full rounded-lg border bg-muted object-contain" /> : <div className="grid h-28 place-items-center rounded-lg border bg-muted text-xs text-muted-foreground">Tiada</div>}</figure>
          ))}
        </div>

        {b.handover && <Trip b={b} />}

        {b.status === 'pending' && (
          <label className="mt-5 flex items-center gap-2 rounded-lg border bg-muted/50 p-3 text-sm">
            <input type="checkbox" className="size-4 accent-primary" checked={b.verified} onChange={(e) => act({ verified: e.target.checked }, e.target.checked ? 'Ditanda disemak' : 'Tanda disemak dibuang')} />
            Resit, IC dan lesen dah disemak dan sepadan
          </label>
        )}

        {panel === 'handover' && <HandoverForm b={b} staff={staff} onDone={() => setPanel(null)} />}
        {panel === 'return' && <ReturnForm b={b} staff={staff} onDone={() => setPanel(null)} />}

        {!panel && <>
          <Separator className="my-5" />
          <div className="flex flex-wrap gap-2">
            {b.status === 'pending' && <Button disabled={!b.verified || clash.length > 0} onClick={() => act({ status: 'confirmed' }, 'Tempahan disahkan')}><Check />Sahkan tempahan</Button>}
            {b.status === 'confirmed' && <Button onClick={() => setPanel('handover')}><KeyRound />Serah kereta</Button>}
            {b.status === 'ongoing' && <Button onClick={() => setPanel('return')}><Undo2 />Terima kereta pulang</Button>}
            <Button variant="outline" onClick={() => setPanel('agreement')}><FileText />Perjanjian sewa</Button>
            {b.status === 'pending' && <Button variant="whatsapp" href={waLink(b.cust.phone, m.confirm)} target="_blank" rel="noopener"><MessageCircle />WhatsApp pengesahan</Button>}
            {b.status === 'confirmed' && <Button variant="whatsapp" href={waLink(b.cust.phone, m.remind)} target="_blank" rel="noopener"><MessageCircle />Peringatan ambil</Button>}
            {b.status === 'ongoing' && <Button variant="whatsapp" href={waLink(b.cust.phone, isOverdue(b) ? m.late : m.returnRemind)} target="_blank" rel="noopener"><MessageCircle />{isOverdue(b) ? 'Tanya bila pulang' : 'Peringatan pulang'}</Button>}
            {b.status === 'returned' && <Button variant="whatsapp" href={waLink(b.cust.phone, m.thanks)} target="_blank" rel="noopener"><MessageCircle />Terima kasih + review</Button>}
            {['pending', 'confirmed'].includes(b.status) && !staff && <Button variant="ghost" className="text-destructive" onClick={() => confirm(`Batal tempahan ${b.id}?`) && act({ status: 'cancelled' }, 'Tempahan dibatalkan')}><X />Batal</Button>}
          </div>
        </>}
      </DialogContent>
    </Dialog>
  )
}

const K = ({ children }) => <span className="text-muted-foreground">{children}</span>
function Alert({ tone, icon: I, children }) {
  return <p className={cn('mt-3 flex items-start gap-2 rounded-lg border px-3 py-2 text-sm font-medium', tone === 'danger' ? 'border-red-200 bg-red-50 text-red-800' : 'border-amber-200 bg-amber-50 text-amber-900')}><I className="mt-0.5 size-4 shrink-0" />{children}</p>
}

function Trip({ b }) {
  const h = b.handover, r = b.ret
  return (
    <div className="mt-5 grid gap-3 sm:grid-cols-2">
      <div className="rounded-lg border p-3 text-sm"><p className="mb-1 font-bold text-navy">Serahan</p>
        <p className="text-muted-foreground">{fmtDT(h.at)} oleh {h.by}</p><p>{h.mileage.toLocaleString('en-MY')} km · minyak {FUEL[h.fuel]}</p>{h.notes && <p className="text-muted-foreground">Nota: {h.notes}</p>}
        {h.photos?.length > 0 && <div className="mt-2 flex gap-1.5">{h.photos.map((p, i) => <img key={i} src={p} alt={`Gambar serahan ${i + 1}`} className="size-12 rounded border object-cover" />)}</div>}
      </div>
      {r && <div className="rounded-lg border p-3 text-sm"><p className="mb-1 font-bold text-navy">Pulang</p>
        <p className="text-muted-foreground">{fmtDT(r.at)}</p><p>{r.mileage.toLocaleString('en-MY')} km ({(r.mileage - h.mileage).toLocaleString('en-MY')} km dipandu) · minyak {FUEL[r.fuel]}</p>
        {r.charges.map((x) => <p key={x.label} className="text-amber-800">{x.label}: {rm(x.amount)}</p>)}
        {r.damage && <p className="text-red-700">Kerosakan: {r.damage}</p>}
        <p className="font-semibold">Deposit dipulangkan: {rm(r.refund)}</p>
      </div>}
    </div>
  )
}

function HandoverForm({ b, staff, onDone }) {
  const c = carOf(b.carId)
  const [f, setF] = useState({ at: nowDT(), mileage: c.mileage, fuel: 8, ic: false, licence: false, deposit: false, payBy: 'Tunai', photos: [], notes: '', by: staff || 'Owner' })
  const up = (p) => setF((x) => ({ ...x, ...p }))
  const ready = f.ic && f.licence && f.deposit && f.mileage >= c.mileage
  const submit = () => {
    if (!ready) return toast(f.mileage < c.mileage ? `Mileage tak boleh kurang dari ${c.mileage.toLocaleString('en-MY')} km` : 'Tandakan semua semakan dulu')
    const ok = db.update(b.id, { status: 'ongoing', depositStatus: 'held', handover: { at: f.at, mileage: +f.mileage, fuel: f.fuel, checks: { ic: f.ic, licence: f.licence, deposit: f.deposit }, payBy: f.payBy, photos: f.photos, notes: f.notes.trim(), by: f.by } })
    if (!ok) return toast('Storan browser penuh, buang beberapa gambar')
    db.updateCar(c.id, { mileage: +f.mileage }); toast(`${c.name} diserahkan`); onDone()
  }
  return (
    <div className="mt-5 space-y-4 rounded-xl border-2 border-primary/30 bg-accent/40 p-4">
      <p className="flex items-center gap-2 font-bold text-navy"><KeyRound className="size-4" />Serah kereta kepada pelanggan</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5"><Label htmlFor="h-km" className="text-xs">Mileage sekarang (km)</Label><Input id="h-km" type="number" inputMode="numeric" value={f.mileage} onChange={(e) => up({ mileage: e.target.value })} /></div>
        <div className="space-y-1.5"><Label htmlFor="h-fuel" className="text-xs">Paras minyak</Label><FuelPicker id="h-fuel" value={f.fuel} onChange={(fuel) => up({ fuel })} /></div>
      </div>
      <div className="grid gap-2 text-sm">
        {[['ic', `IC asal disemak, sepadan dengan ${fmtIC(b.cust.ic)}`], ['licence', 'Lesen asal disemak dan masih sah'], ['deposit', `Deposit ${rm(b.q.deposit)} diterima`]].map(([k, l]) => (
          <label key={k} className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-primary" checked={f[k]} onChange={(e) => up({ [k]: e.target.checked })} />{l}
            {k === 'deposit' && <NativeSelect aria-label="Cara bayar deposit" value={f.payBy} onChange={(e) => up({ payBy: e.target.value })} className="ml-auto h-8 w-auto text-xs"><option>Tunai</option><option>DuitNow</option><option>Kad</option></NativeSelect>}</label>
        ))}
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs">Gambar keadaan kereta (pilihan, sampai 4)</Label>
        <div className="flex flex-wrap gap-2">
          {f.photos.map((p, i) => <button key={i} type="button" onClick={() => up({ photos: f.photos.filter((_, j) => j !== i) })} className="relative" aria-label="Buang gambar"><img src={p} alt="" className="size-16 rounded border object-cover" /><X className="absolute -right-1.5 -top-1.5 size-4 rounded-full bg-white p-0.5 shadow" /></button>)}
          {f.photos.length < 4 && <FileDrop id="h-photo" label="Tambah gambar" hint="Depan, belakang, kiri, kanan" className="min-w-56 flex-1" onFile={(img, err) => (img ? up({ photos: [...f.photos, img] }) : toast(err))} />}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
        <div className="space-y-1.5"><Label htmlFor="h-notes" className="text-xs">Calar atau kerosakan sedia ada</Label><Input id="h-notes" value={f.notes} onChange={(e) => up({ notes: e.target.value })} placeholder="Contoh: calar kecil bumper belakang kiri" /></div>
        <div className="space-y-1.5"><Label htmlFor="h-by" className="text-xs">Diserah oleh</Label><NativeSelect id="h-by" value={f.by} onChange={(e) => up({ by: e.target.value })}>{STAFF.map((s) => <option key={s}>{s}</option>)}</NativeSelect></div>
      </div>
      <div className="flex gap-2"><Button onClick={submit} disabled={!ready}><Car />Sahkan serahan</Button><Button variant="ghost" onClick={onDone}>Batal</Button></div>
    </div>
  )
}

function ReturnForm({ b, staff, onDone }) {
  const c = carOf(b.carId); const h = b.handover
  const [f, setF] = useState({ at: nowDT(), mileage: h.mileage, fuel: h.fuel, damage: '', damageFee: '', dirty: false, notes: '', by: staff || 'Owner' })
  const up = (p) => setF((x) => ({ ...x, ...p }))
  const late = lateCharge(b, f.at)
  const fuelShort = Math.max(0, h.fuel - f.fuel)
  const charges = [
    late && { label: `Pulang lewat ${late.hours} jam`, amount: late.amount },
    fuelShort > 0 && { label: `Minyak kurang ${fuelShort}/8 tangki`, amount: fuelShort * BIZ.fuelFeePerBar },
    f.dirty && { label: 'Cucian dalam (kotor atau bau rokok)', amount: 5000 },
    +f.damageFee > 0 && { label: 'Kerosakan', amount: Math.round(+f.damageFee * 100) },
  ].filter(Boolean)
  const total = charges.reduce((a, x) => a + x.amount, 0)
  const refund = Math.max(0, b.q.deposit - total); const owe = Math.max(0, total - b.q.deposit)
  const submit = () => {
    if (+f.mileage < h.mileage) return toast(`Mileage tak boleh kurang dari ${h.mileage.toLocaleString('en-MY')} km`)
    const ok = db.update(b.id, { status: 'returned', depositStatus: refund === b.q.deposit ? 'refunded' : 'partial', ret: { at: f.at, mileage: +f.mileage, fuel: f.fuel, damage: f.damage.trim(), notes: f.notes.trim(), charges, refund, owe, by: f.by } })
    if (!ok) return toast('Storan browser penuh')
    db.updateCar(c.id, { mileage: +f.mileage }); toast(`${c.name} diterima pulang`); onDone()
  }
  return (
    <div className="mt-5 space-y-4 rounded-xl border-2 border-primary/30 bg-accent/40 p-4">
      <p className="flex items-center gap-2 font-bold text-navy"><Undo2 className="size-4" />Terima kereta pulang</p>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5"><Label htmlFor="r-at" className="text-xs">Masa pulang</Label><Input id="r-at" type="datetime-local" value={f.at} onChange={(e) => up({ at: e.target.value })} /></div>
        <div className="space-y-1.5"><Label htmlFor="r-km" className="text-xs">Mileage (serah: {h.mileage.toLocaleString('en-MY')})</Label><Input id="r-km" type="number" inputMode="numeric" value={f.mileage} onChange={(e) => up({ mileage: e.target.value })} /></div>
        <div className="space-y-1.5"><Label htmlFor="r-fuel" className="text-xs">Minyak (serah: {FUEL[h.fuel]})</Label><FuelPicker id="r-fuel" value={f.fuel} onChange={(fuel) => up({ fuel })} /></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
        <div className="space-y-1.5"><Label htmlFor="r-dmg" className="text-xs">Kerosakan baru (jika ada)</Label><Input id="r-dmg" value={f.damage} onChange={(e) => up({ damage: e.target.value })} placeholder="Contoh: kemek pintu kiri" /></div>
        <div className="space-y-1.5"><Label htmlFor="r-fee" className="text-xs">Caj kerosakan (RM)</Label><Input id="r-fee" type="number" inputMode="decimal" min="0" value={f.damageFee} onChange={(e) => up({ damageFee: e.target.value })} placeholder="0" /></div>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-primary" checked={f.dirty} onChange={(e) => up({ dirty: e.target.checked })} />Kereta kotor atau bau rokok (caj cucian {rm(5000)})</label>
      <div className="rounded-lg border bg-white p-3 text-sm">
        {charges.length ? charges.map((x) => <div key={x.label} className="flex justify-between"><span>{x.label}</span><span className="font-semibold">{rm(x.amount)}</span></div>) : <p className="text-muted-foreground">Tiada caj tambahan.</p>}
        <Separator className="my-2" />
        <div className="flex justify-between font-bold text-emerald-700"><span>Pulangkan deposit</span><span>{rm(refund)}</span></div>
        {owe > 0 && <div className="flex justify-between font-bold text-red-700"><span>Pelanggan perlu bayar lagi</span><span>{rm(owe)}</span></div>}
      </div>
      <div className="flex gap-2"><Button onClick={submit}><Check />Sahkan pulang</Button><Button variant="ghost" onClick={onDone}>Batal</Button></div>
    </div>
  )
}

const TERMS = [
  `Penyewa mesti berumur ${BIZ.minAge} tahun ke atas dan memegang lesen memandu kompeten yang sah sepanjang tempoh sewa.`,
  'Hanya penyewa dan pemandu tambahan yang didaftarkan dibenarkan memandu kenderaan ini.',
  `Kenderaan perlu dipulangkan dengan paras minyak yang sama. Kekurangan dicaj ${rm(BIZ.fuelFeePerBar)} bagi setiap 1/8 tangki.`,
  `Pemulangan lewat lebih ${BIZ.graceMins} minit dicaj ${rm(BIZ.lateFeePerHour)} sejam.`,
  'Saman, tol, parkir dan kompaun sepanjang tempoh sewa adalah tanggungan penyewa.',
  'Merokok, membawa haiwan peliharaan dan durian dalam kenderaan tidak dibenarkan.',
  'Sebarang kemalangan atau kerosakan mesti dilaporkan kepada LZR dan balai polis dalam masa 24 jam.',
  'Deposit keselamatan dipulangkan selepas kenderaan diperiksa, ditolak caj yang berkenaan.',
]

export function Agreement({ b, onClose }) {
  const c = carOf(b.carId)
  const line = (l, v) => <div className="flex gap-2 border-b border-dashed py-1"><span className="w-36 shrink-0 text-slate-500">{l}</span><span className="font-medium">{v}</span></div>
  // Rendered outside the app root so printing can hide everything else.
  return createPortal(<div className="print-root">
    <Dialog open onOpenChange={onClose}>
      <DialogContent onClose={onClose} className="print-area bg-white text-[13px] text-slate-900 sm:max-w-3xl">
        <div className="flex items-start justify-between gap-4 border-b-2 border-slate-900 pb-3">
          <div><p className="text-xl font-black italic text-primary">LZR <span className="not-italic text-slate-900">Car Rental</span></p><p className="text-xs text-slate-500">WhatsApp +{BIZ.wa}</p></div>
          <div className="text-right"><p className="text-base font-extrabold">PERJANJIAN SEWA KENDERAAN</p><p className="text-xs text-slate-500">No. {b.id} · {fmtD(b.created, { day: 'numeric', month: 'long', year: 'numeric' })}</p></div>
        </div>
        <div className="mt-4 grid gap-x-8 sm:grid-cols-2">
          <div><p className="mb-1 font-bold">Penyewa</p>{line('Nama', b.cust.name)}{line('No. IC', fmtIC(b.cust.ic))}{line('Telefon', '+' + b.cust.phone)}{line('No. lesen', `${b.cust.licence} (tamat ${fmtD(b.cust.licenceExp, { day: 'numeric', month: 'short', year: 'numeric' })})`)}</div>
          <div><p className="mb-1 font-bold">Kenderaan</p>{line('Model', `${c.name} ${c.year}`)}{line('No. plat', c.plate)}{line('Mileage keluar', b.handover ? `${b.handover.mileage.toLocaleString('en-MY')} km` : '______________')}{line('Minyak keluar', b.handover ? FUEL[b.handover.fuel] : '______________')}</div>
        </div>
        <div className="mt-4 grid gap-x-8 sm:grid-cols-2">
          <div><p className="mb-1 font-bold">Tempoh sewa</p>{line('Ambil', `${fmtDT(b.pickupAt)}, ${where(b, b.pickupLoc)}`)}{line('Pulang', `${fmtDT(b.returnAt)}, ${where(b, b.returnLoc)}`)}{line('Pemandu tambahan', b.addons.includes('driver') ? 'Ya' : 'Tiada')}</div>
          <div><p className="mb-1 font-bold">Bayaran</p><PriceLines q={b.q} className="text-[13px]" /><div className="mt-1 flex justify-between border-t pt-1 font-bold"><span>Jumlah sewa</span><span>{rm(b.q.total)}</span></div><div className="flex justify-between"><span>Deposit keselamatan</span><span>{rm(b.q.deposit)}</span></div></div>
        </div>
        <p className="mt-4 font-bold">Terma dan syarat</p>
        <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-[12px] text-slate-700">{TERMS.map((t) => <li key={t}>{t}</li>)}</ol>
        <p className="mt-2 text-[11px] text-slate-400">Terma di atas ialah contoh untuk demo dan akan diganti dengan terma sebenar LZR.</p>
        <div className="mt-8 grid grid-cols-2 gap-10">
          {['Tandatangan penyewa', 'Wakil LZR Car Rental'].map((l) => <div key={l}><div className="h-12 border-b border-slate-900" /><p className="mt-1 text-xs">{l}</p><p className="text-xs text-slate-500">Tarikh:</p></div>)}
        </div>
        <div className="no-print mt-6 flex gap-2"><Button onClick={() => print()}><Printer />Cetak atau simpan PDF</Button><Button variant="ghost" onClick={onClose}>Tutup</Button></div>
      </DialogContent>
    </Dialog>
  </div>, document.body)
}
