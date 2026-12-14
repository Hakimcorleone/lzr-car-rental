import { useState } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, Ban, CalendarPlus, Car, Check, FileText, GraduationCap, KeyRound, MessageCircle, Printer, Truck, Undo2, Wallet, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input, Label, NativeSelect, Separator } from '@/components/ui/input'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { toast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import { BIZ, DEPOSIT, FUEL, STATUS, TIMES, addWorkingDays, ageFromIC, balanceDue, carOf, db, fmtD, fmtDT, fmtDays, fmtIC, isOverdue, lateCharge, mapsLink, messages, nowDT, quote, rm, today, useDB, waLink, where } from '@/store'
import { FileDrop, FuelPicker, PriceLines } from './shared'

export const STAFF = ['Azlan', 'Shah', 'Owner']
const dShort = (s) => fmtD(s, { day: 'numeric', month: 'short', year: 'numeric' })

export function BookingDialog({ id, onClose, staff }) {
  const { bookings } = useDB()
  const b = bookings.find((x) => x.id === id)
  const [panel, setPanel] = useState(null) // 'handover' | 'return' | 'extend' | 'agreement'
  if (!b) return null
  const c = carOf(b.carId); const m = messages(b)
  const age = ageFromIC(b.cust.ic, new Date(b.pickupAt))
  const black = db.blacklisted(b.cust.ic)
  const clash = ['pending', 'confirmed'].includes(b.status) ? db.conflicts(b.carId, b.pickupAt, b.returnAt, b.id) : []
  const licenceBad = b.cust.licenceExp < b.returnAt.slice(0, 10)
  const act = (patch, msg) => { if (db.update(b.id, patch)) toast(msg); else toast.error('Storan browser penuh') }
  const wa = (text, label, variant = 'whatsapp') => <Button variant={variant} href={waLink(b.cust.phone, text)} target="_blank" rel="noopener"><MessageCircle />{label}</Button>

  if (panel === 'agreement') return <Agreement b={b} onClose={() => setPanel(null)} />
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent onClose={onClose} className="sm:max-w-2xl">
        <div className="flex flex-wrap items-center gap-2 pr-8"><DialogTitle>{b.id}</DialogTitle><Badge variant={b.status}>{STATUS[b.status]}</Badge>{isOverdue(b) && <Badge variant="danger">Lewat pulang</Badge>}{b.cust.student && <Badge variant="secondary"><GraduationCap />Pelajar</Badge>}</div>
        <DialogDescription className="mt-1">{c.name} · {c.plate} · ditempah {fmtDT(b.created)}</DialogDescription>

        {black && <Alert tone="danger" icon={Ban}>Pelanggan ni dalam senarai hitam: {black}</Alert>}
        {clash.length > 0 && <Alert tone="danger" icon={AlertTriangle}>Bertindih dengan {clash.map((x) => x.id).join(', ')} untuk kereta yang sama. Tukar tarikh atau batal salah satu.</Alert>}
        {licenceBad && <Alert tone="warn" icon={AlertTriangle}>Lesen tamat {dShort(b.cust.licenceExp)}, sebelum tarikh pulang.</Alert>}
        {b.q.feeTbc && ['pending', 'confirmed'].includes(b.status) && <Alert tone="warn" icon={Truck}>Caj hantar belum ditetapkan. Isi di bawah dan maklumkan pelanggan.</Alert>}

        <div className="mt-5 grid gap-x-4 gap-y-2.5 text-sm sm:grid-cols-[130px_1fr]">
          <K>Penyewa</K><span><b>{b.cust.name}</b><span className="block text-muted-foreground">IC {fmtIC(b.cust.ic)}{age !== null && ` · ${age} tahun`}</span><a className="text-primary hover:underline" href={waLink(b.cust.phone, `Salam ${b.cust.name.split(' ')[0]}, ni ${BIZ.name}.`)} target="_blank" rel="noopener">+{b.cust.phone}</a><span className="block text-muted-foreground">{b.cust.address}</span></span>
          <K>Kecemasan</K><span>{b.cust.emName} ({b.cust.emRel}) · <a className="text-primary hover:underline" href={`tel:+${b.cust.emPhone}`}>+{b.cust.emPhone}</a></span>
          <K>Lesen</K><span>{b.cust.licence} · tamat {dShort(b.cust.licenceExp)}</span>
          <K>Ambil</K><span><b>{fmtDT(b.pickupAt)}</b><span className="block text-muted-foreground">{where(b, b.pickupLoc)} {b.pickupLoc === 'delivery' && <a className="text-primary hover:underline" href={mapsLink(b.address)} target="_blank" rel="noopener">Maps</a>}</span></span>
          <K>Pulang</K><span><b>{fmtDT(b.returnAt)}</b> · {fmtDays(b.q)}<span className="block text-muted-foreground">{where(b, b.returnLoc)}</span>{b.ext?.length > 0 && <span className="block text-xs text-violet-700">Disambung {b.ext.length}× (asal {fmtDT(b.ext[0].from)})</span>}</span>
          <K>Destinasi</K><span>{b.destination || '—'}</span>
          {b.notes && <><K>Nota</K><span className="rounded-md bg-amber-50 px-2 py-1 text-amber-900">{b.notes}</span></>}
          <K>Bayaran</K>
          <div className="rounded-lg border p-3">
            <PriceLines q={b.q} />
            <Separator className="my-2" />
            <div className="flex justify-between font-bold"><span>Jumlah sewa{b.q.feeTbc && ' (tanpa caj hantar)'}</span><span>{rm(b.q.total)}</span></div>
            <div className="mt-1 flex justify-between text-muted-foreground"><span>{b.handover ? 'Sewa dibayar masa ambil kunci' : 'Dibayar sebelum ambil kunci'}</span><span>{b.handover ? `${b.handover.payBy} ✓` : 'belum'}</span></div>
            <div className="flex justify-between text-muted-foreground"><span>Deposit {rm(BIZ.deposit)} (masa tempah)</span><span>{DEPOSIT[b.depositStatus]}</span></div>
          </div>
        </div>

        {b.pickupLoc === 'delivery' && ['pending', 'confirmed'].includes(b.status) && !staff && <DeliveryFee b={b} />}

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[['Resit deposit', b.receipt], ['IC', b.docs.ic], ['Lesen', b.docs.licence], ['Bil air / api', b.docs.bill], ['Kad pelajar', b.docs.student]].map(([l, src]) => (b.cust.student || l !== 'Kad pelajar') && (
            <figure key={l}><figcaption className="mb-1 text-xs font-semibold text-muted-foreground">{l}</figcaption>{src ? <img src={src} alt={`${l} ${b.id}`} className="h-24 w-full rounded-lg border bg-muted object-contain" /> : <div className="grid h-24 place-items-center rounded-lg border bg-muted text-xs text-muted-foreground">Tiada</div>}</figure>
          ))}
        </div>

        {b.handover && <Trip b={b} />}
        {b.depositStatus === 'due' && <Alert tone="warn" icon={Wallet}>Pulangkan deposit {rm(b.ret.refund)} sebelum {dShort(b.ret.refundBy)} ({BIZ.refundDays} hari bekerja).</Alert>}

        {b.status === 'pending' && (
          <label className="mt-5 flex items-center gap-2 rounded-lg border bg-muted/50 p-3 text-sm">
            <input type="checkbox" className="size-4 accent-primary" checked={b.verified} onChange={(e) => act({ verified: e.target.checked }, e.target.checked ? 'Ditanda disemak' : 'Tanda disemak dibuang')} />
            Resit deposit, IC, lesen dan bil dah disemak dan sepadan
          </label>
        )}

        {panel === 'handover' && <HandoverForm b={b} staff={staff} onDone={() => setPanel(null)} />}
        {panel === 'return' && <ReturnForm b={b} staff={staff} onDone={() => setPanel(null)} />}
        {panel === 'extend' && <ExtendForm b={b} onDone={() => setPanel(null)} />}

        {!panel && <>
          <Separator className="my-5" />
          <div className="flex flex-wrap gap-2">
            {b.status === 'pending' && <Button disabled={!b.verified || clash.length > 0} onClick={() => act({ status: 'confirmed' }, 'Tempahan disahkan')}><Check />Sahkan tempahan</Button>}
            {b.status === 'confirmed' && <Button onClick={() => setPanel('handover')}><KeyRound />Serah kereta</Button>}
            {b.status === 'ongoing' && <Button onClick={() => setPanel('return')}><Undo2 />Terima kereta pulang</Button>}
            {b.status === 'ongoing' && <Button variant="outline" onClick={() => setPanel('extend')}><CalendarPlus />Tambah hari</Button>}
            {b.depositStatus === 'due' && !staff && <Button onClick={() => act({ depositStatus: 'refunded', ret: { ...b.ret, refundedAt: today() } }, 'Deposit ditanda dipulangkan')}><Wallet />Deposit dah dipulangkan</Button>}
            <Button variant="outline" onClick={() => setPanel('agreement')}><FileText />Perjanjian sewa</Button>
            {b.status === 'pending' && wa(m.confirm, 'WhatsApp pengesahan')}
            {b.status === 'confirmed' && wa(m.remind, 'Peringatan ambil')}
            {b.status === 'ongoing' && wa(isOverdue(b) ? m.late : m.returnRemind, isOverdue(b) ? 'Tanya bila pulang' : 'Peringatan pulang')}
            {b.depositStatus === 'due' && wa(m.refund, 'Maklum deposit')}
            {b.depositStatus === 'refunded' && b.status === 'returned' && wa(m.refunded, 'Deposit dah masuk')}
            {['pending', 'confirmed'].includes(b.status) && !staff && <Button variant="ghost" className="text-destructive" onClick={() => confirm(`Batal tempahan ${b.id}? Deposit ${rm(BIZ.deposit)} tidak dipulangkan.`) && act({ status: 'cancelled', depositStatus: 'forfeit' }, 'Tempahan dibatalkan, deposit hangus')}><X />Batal</Button>}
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

function DeliveryFee({ b }) {
  const [v, setV] = useState(b.q.feeTbc ? '' : String(b.q.fees[0].amount / 100))
  const save = () => { if (v === '' || +v < 0) return toast.error('Isi caj hantar'); if (db.setDeliveryFee(b, Math.round(+v * 100))) toast('Caj hantar disimpan') }
  return (
    <div className="mt-4 space-y-1.5 rounded-lg border bg-muted/40 p-3">
      <Label htmlFor="d-fee" className="text-xs">Caj hantar ke {b.address.slice(0, 40)} (RM)</Label>
      <div className="flex flex-wrap gap-2">
        <Input id="d-fee" type="number" inputMode="decimal" min="0" value={v} onChange={(e) => setV(e.target.value)} className="w-40" />
        <Button variant="outline" onClick={save}>Simpan</Button>
        {!b.q.feeTbc && <Button variant="whatsapp" href={waLink(b.cust.phone, messages(b).fee)} target="_blank" rel="noopener"><MessageCircle />Maklum caj</Button>}
      </div>
    </div>
  )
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
        {r.owe > 0 && <p className="font-semibold text-red-700">Pelanggan perlu bayar lagi: {rm(r.owe)}</p>}
        <p className="font-semibold">Deposit dipulangkan: {rm(r.refund)}{r.refundedAt ? ` · ${dShort(r.refundedAt)}` : ' · belum'}</p>
      </div>}
    </div>
  )
}

function HandoverForm({ b, staff, onDone }) {
  const c = carOf(b.carId)
  const [f, setF] = useState({ at: nowDT(), mileage: c.mileage, fuel: 8, ic: false, licence: false, paid: false, payBy: 'DuitNow', photos: [], notes: '', by: staff || 'Owner' })
  const up = (p) => setF((x) => ({ ...x, ...p }))
  const ready = f.ic && f.licence && f.paid && +f.mileage >= c.mileage && !b.q.feeTbc
  const submit = () => {
    if (b.q.feeTbc) return toast.error('Tetapkan caj hantar dulu')
    if (!ready) return toast.error(+f.mileage < c.mileage ? `Mileage tak boleh kurang dari ${c.mileage.toLocaleString('en-MY')} km` : 'Tandakan semua semakan dulu')
    const ok = db.update(b.id, { status: 'ongoing', handover: { at: f.at, mileage: +f.mileage, fuel: f.fuel, checks: { ic: f.ic, licence: f.licence, paid: f.paid }, payBy: f.payBy, photos: f.photos, notes: f.notes.trim(), by: f.by } })
    if (!ok) return toast.error('Storan browser penuh, buang beberapa gambar')
    db.updateCar(c.id, { mileage: +f.mileage }); toast(`${c.name} diserahkan`); onDone()
  }
  return (
    <div className="mt-5 space-y-4 rounded-xl border-2 border-primary/30 bg-accent/40 p-4">
      <p className="flex items-center gap-2 font-bold text-navy"><KeyRound className="size-4" />Serah kereta kepada penyewa</p>
      <p className="text-xs font-semibold text-primary">Pembayaran dan dokumen clear baru diberi kunci kereta.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5"><Label htmlFor="h-km" className="text-xs">Mileage sekarang (km)</Label><Input id="h-km" type="number" inputMode="numeric" value={f.mileage} onChange={(e) => up({ mileage: e.target.value })} /></div>
        <div className="space-y-1.5"><Label htmlFor="h-fuel" className="text-xs">Minyak (bar)</Label><FuelPicker id="h-fuel" value={f.fuel} onChange={(fuel) => up({ fuel })} /></div>
      </div>
      <div className="grid gap-2 text-sm">
        {[['ic', `IC asal disemak, sepadan dengan ${fmtIC(b.cust.ic)}`], ['licence', 'Lesen asal disemak dan masih sah'], ['paid', `Sewa ${rm(balanceDue(b))} diterima`]].map(([k, l]) => (
          <label key={k} className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-primary" checked={f[k]} onChange={(e) => up({ [k]: e.target.checked })} />{l}
            {k === 'paid' && <NativeSelect aria-label="Cara bayar" value={f.payBy} onChange={(e) => up({ payBy: e.target.value })} className="ml-auto h-8 w-auto text-xs"><option>DuitNow</option><option>Tunai</option></NativeSelect>}</label>
        ))}
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs">Gambar keadaan kereta (pilihan, sampai 4)</Label>
        <div className="flex flex-wrap gap-2">
          {f.photos.map((p, i) => <button key={i} type="button" onClick={() => up({ photos: f.photos.filter((_, j) => j !== i) })} className="relative" aria-label="Buang gambar"><img src={p} alt="" className="size-16 rounded border object-cover" /><X className="absolute -right-1.5 -top-1.5 size-4 rounded-full bg-white p-0.5 shadow" /></button>)}
          {f.photos.length < 4 && <FileDrop id="h-photo" label="Tambah gambar" hint="Depan, belakang, kiri, kanan" className="min-w-56 flex-1" onFile={(img, err) => (img ? up({ photos: [...f.photos, img] }) : toast.error(err))} />}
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
  const [f, setF] = useState({ at: nowDT(), mileage: h.mileage, fuel: h.fuel, smoke: false, alcohol: false, toll: '', damage: '', damageFee: '', notes: '', by: staff || 'Owner' })
  const up = (p) => setF((x) => ({ ...x, ...p }))
  const late = lateCharge(b, f.at)
  const fuelShort = Math.max(0, h.fuel - f.fuel)
  const charges = [
    late && { label: `Lewat ${late.hours} jam (${late.rule})`, amount: late.amount },
    fuelShort > 0 && { label: `Minyak kurang ${fuelShort} bar × ${rm(BIZ.fuelFeePerBar)}`, amount: fuelShort * BIZ.fuelFeePerBar },
    f.smoke && { label: 'Bau rokok / habuk rokok', amount: BIZ.smokeFee },
    f.alcohol && { label: 'Bau arak / muntah', amount: BIZ.alcoholFee },
    +f.toll > 0 && { label: 'Tol RFID digunakan', amount: Math.round(+f.toll * 100) },
    +f.damageFee > 0 && { label: f.damage.trim() ? `Kerosakan / saman: ${f.damage.trim()}` : 'Kerosakan / saman', amount: Math.round(+f.damageFee * 100) },
  ].filter(Boolean)
  const total = charges.reduce((a, x) => a + x.amount, 0)
  const refund = Math.max(0, BIZ.deposit - total); const owe = Math.max(0, total - BIZ.deposit)
  const early = new Date(f.at) < new Date(b.returnAt) - 36e5
  const submit = () => {
    if (+f.mileage < h.mileage) return toast.error(`Mileage tak boleh kurang dari ${h.mileage.toLocaleString('en-MY')} km`)
    const ok = db.update(b.id, { status: 'returned', depositStatus: refund > 0 ? 'due' : 'used', ret: { at: f.at, mileage: +f.mileage, fuel: f.fuel, notes: f.notes.trim(), charges, refund, owe, by: f.by, refundBy: addWorkingDays(f.at, BIZ.refundDays), refundedAt: null } })
    if (!ok) return toast.error('Storan browser penuh')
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
      {early && <p className="text-xs text-muted-foreground">Pulang awal: tiada pemulangan duit sewa (ikut terma).</p>}
      <div className="grid gap-2 text-sm sm:grid-cols-2">
        <label className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-primary" checked={f.smoke} onChange={(e) => up({ smoke: e.target.checked })} />Bau rokok / habuk rokok ({rm(BIZ.smokeFee)})</label>
        <label className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-primary" checked={f.alcohol} onChange={(e) => up({ alcohol: e.target.checked })} />Bau arak / muntah ({rm(BIZ.alcoholFee)})</label>
      </div>
      <div className="grid gap-4 sm:grid-cols-[140px_1fr_140px]">
        <div className="space-y-1.5"><Label htmlFor="r-toll" className="text-xs">Tol RFID (RM)</Label><Input id="r-toll" type="number" inputMode="decimal" min="0" value={f.toll} onChange={(e) => up({ toll: e.target.value })} placeholder="0" /></div>
        <div className="space-y-1.5"><Label htmlFor="r-dmg" className="text-xs">Kerosakan atau saman (jika ada)</Label><Input id="r-dmg" value={f.damage} onChange={(e) => up({ damage: e.target.value })} placeholder="Contoh: kemek pintu kiri" /></div>
        <div className="space-y-1.5"><Label htmlFor="r-fee" className="text-xs">Caj (RM)</Label><Input id="r-fee" type="number" inputMode="decimal" min="0" value={f.damageFee} onChange={(e) => up({ damageFee: e.target.value })} placeholder="0" /></div>
      </div>
      <div className="rounded-lg border bg-white p-3 text-sm">
        {charges.length ? charges.map((x) => <div key={x.label} className="flex justify-between gap-4"><span>{x.label}</span><span className="shrink-0 font-semibold">{rm(x.amount)}</span></div>) : <p className="text-muted-foreground">Tiada caj tambahan.</p>}
        <Separator className="my-2" />
        <div className="flex justify-between font-bold text-emerald-700"><span>Deposit dipulangkan (dalam {BIZ.refundDays} hari bekerja)</span><span>{rm(refund)}</span></div>
        {owe > 0 && <div className="flex justify-between font-bold text-red-700"><span>Penyewa perlu bayar lagi</span><span>{rm(owe)}</span></div>}
      </div>
      <div className="flex gap-2"><Button onClick={submit}><Check />Sahkan pulang</Button><Button variant="ghost" onClick={onDone}>Batal</Button></div>
    </div>
  )
}

function ExtendForm({ b, onDone }) {
  const [d, setD] = useState(b.returnAt.slice(0, 10)); const [t, setT] = useState(b.returnAt.slice(11, 16)); const [paidBy, setPaidBy] = useState('DuitNow')
  const to = `${d}T${t}`; const valid = new Date(to) > new Date(b.returnAt)
  const q = valid && quote({ carId: b.carId, pickupAt: b.pickupAt, returnAt: to, pickupLoc: b.pickupLoc, returnLoc: b.returnLoc, deliveryFee: b.deliveryFee })
  const extra = q ? q.total - b.q.total : 0
  const clash = valid ? db.conflicts(b.carId, b.returnAt, to, b.id) : []
  const save = () => { const err = db.extend(b, to, paidBy); if (err) return toast.error(err); toast('Sewa disambung'); onDone() }
  return (
    <div className="mt-5 space-y-4 rounded-xl border-2 border-primary/30 bg-accent/40 p-4">
      <p className="flex items-center gap-2 font-bold text-navy"><CalendarPlus className="size-4" />Tambah hari sewa</p>
      <p className="text-xs text-muted-foreground">Bayaran tambahan perlu ditransfer terus lepas setuju. Tak boleh sambung kalau kereta dah ditempah orang lain.</p>
      <div className="grid gap-3 sm:grid-cols-[1fr_110px_140px]">
        <div className="space-y-1.5"><Label htmlFor="x-d" className="text-xs">Pulang baru</Label><Input id="x-d" type="date" min={b.returnAt.slice(0, 10)} value={d} onChange={(e) => setD(e.target.value)} /></div>
        <div className="space-y-1.5"><Label htmlFor="x-t" className="text-xs">Masa</Label><NativeSelect id="x-t" value={t} onChange={(e) => setT(e.target.value)}>{TIMES.map((x) => <option key={x}>{x}</option>)}</NativeSelect></div>
        <div className="space-y-1.5"><Label htmlFor="x-p" className="text-xs">Bayaran</Label><NativeSelect id="x-p" value={paidBy} onChange={(e) => setPaidBy(e.target.value)}><option>DuitNow</option><option>Tunai</option></NativeSelect></div>
      </div>
      {clash.length > 0 ? <Alert tone="danger" icon={AlertTriangle}>Kereta dah ditempah ({clash.map((x) => x.id).join(', ')}). Pilih tarikh lebih awal.</Alert>
        : q && <p className="text-sm">Jumlah baru {fmtDays(q)}: <b>{rm(q.total)}</b> · tambahan <b className="text-primary">{rm(extra)}</b></p>}
      <div className="flex gap-2"><Button onClick={save} disabled={!valid || clash.length > 0}><Check />Bayaran {rm(extra)} diterima, sambung</Button><Button variant="ghost" onClick={onDone}>Batal</Button></div>
    </div>
  )
}

export const TERMS = [
  'Pulangkan kenderaan dalam keadaan yang sama seperti diterima, dengan jumlah minyak yang sama. Denda RM20 dikenakan bagi setiap bar yang kurang.',
  "Touch 'n Go tidak disediakan. Jika RFID kenderaan digunakan, penyewa perlu menggantikan jumlah yang sama.",
  'Sebarang kemalangan dan saman semasa menyewa adalah tanggungjawab penyewa.',
  'Jika tertinggal barang berharga dalam kereta, maklumkan segera kepada kami untuk disimpan. Kami tidak bertanggungjawab atas kehilangan barang.',
  'Lambat memulangkan kereta: denda RM20 setiap jam, maksimum 6 jam. Lebih 6 jam dikenakan caj separuh hari; lebih separuh hari dikenakan caj 1 hari, dan seterusnya.',
  'Tiada pemulangan duit sewa jika kereta dipulangkan lebih awal dari waktu dalam perjanjian.',
  'Dilarang merokok dalam kereta. Denda RM50 jika ada bau rokok atau habuk rokok.',
  'Dilarang minum minuman keras dalam kereta. Denda RM50 jika ada bau arak atau muntah.',
  'Caj penghantaran berlainan mengikut kawasan.',
  'Deposit RM100 dikembalikan dalam 5 hari bekerja selepas kereta dipulangkan. Deposit tidak dipulangkan jika tempahan dibatalkan.',
  'Penambahan hari perlu dimaklumkan sebelum tamat perjanjian, kecuali tarikh yang sudah ditempah orang lain. Bayaran tambahan perlu ditransfer terus selepas persetujuan.',
  'Pembayaran dan dokumen mesti clear sebelum kunci kereta diberi.',
]

export function Agreement({ b, onClose }) {
  const c = carOf(b.carId)
  const line = (l, v) => <div className="flex gap-2 border-b border-dashed py-1"><span className="w-32 shrink-0 text-slate-500">{l}</span><span className="font-medium">{v}</span></div>
  // Rendered outside the app root so printing can hide everything else.
  return createPortal(<div className="print-root">
    <Dialog open onOpenChange={onClose}>
      <DialogContent onClose={onClose} className="print-area bg-white text-[13px] text-slate-900 sm:max-w-3xl">
        <div className="flex items-start justify-between gap-4 border-b-2 border-slate-900 pb-3 pr-8">
          <div><img src="./lzr-logo.png" alt={BIZ.name} className="h-12 w-auto" /><p className="mt-1 text-xs text-slate-500">{BIZ.phone}</p></div>
          <div className="text-right"><p className="text-base font-extrabold">PERJANJIAN SEWA KENDERAAN</p><p className="text-xs text-slate-500">No. {b.id} · {fmtD(b.created, { day: 'numeric', month: 'long', year: 'numeric' })}</p></div>
        </div>
        <div className="mt-4 grid gap-x-8 sm:grid-cols-2">
          <div><p className="mb-1 font-bold">Penyewa</p>{line('Nama', b.cust.name)}{line('No. IC', fmtIC(b.cust.ic))}{line('Alamat', b.cust.address)}{line('No. telefon', '+' + b.cust.phone)}{line('No. lesen', `${b.cust.licence} (tamat ${dShort(b.cust.licenceExp)})`)}{line('Kecemasan', `${b.cust.emName} (${b.cust.emRel}), +${b.cust.emPhone}`)}</div>
          <div><p className="mb-1 font-bold">Kenderaan</p>{line('Jenis kereta', `${c.name} ${c.year}`)}{line('No. plat', c.plate)}{line('Mileage keluar', b.handover ? `${b.handover.mileage.toLocaleString('en-MY')} km` : '______________')}{line('Minyak keluar', b.handover ? FUEL[b.handover.fuel] : '______________')}{line('Destinasi', b.destination || '—')}</div>
        </div>
        <div className="mt-4 grid gap-x-8 sm:grid-cols-2">
          <div><p className="mb-1 font-bold">Tempoh sewa</p>{line('Ambil', `${fmtDT(b.pickupAt)}`)}{line('Pulang', `${fmtDT(b.returnAt)}`)}{line('Tempat hantar', where(b, b.pickupLoc))}</div>
          <div><p className="mb-1 font-bold">Bayaran</p><PriceLines q={b.q} className="text-[13px]" /><div className="mt-1 flex justify-between border-t pt-1 font-bold"><span>Harga sewa</span><span>{rm(b.q.total)}</span></div><div className="flex justify-between"><span>Deposit</span><span>{rm(BIZ.deposit)}</span></div></div>
        </div>
        <p className="mt-4 font-bold">Terma dan syarat</p>
        <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-[12px] text-slate-700">{TERMS.map((t) => <li key={t}>{t}</li>)}</ol>
        <div className="mt-8 grid grid-cols-2 gap-10">
          {['Tandatangan penyewa', `Wakil ${BIZ.short}`].map((l) => <div key={l}><div className="h-12 border-b border-slate-900" /><p className="mt-1 text-xs">{l}</p><p className="text-xs text-slate-500">Tarikh:</p></div>)}
        </div>
        <div className="no-print mt-6 flex gap-2"><Button onClick={() => print()}><Printer />Cetak atau simpan PDF</Button><Button variant="ghost" onClick={onClose}>Tutup</Button></div>
      </DialogContent>
    </Dialog>
  </div>, document.body)
}
