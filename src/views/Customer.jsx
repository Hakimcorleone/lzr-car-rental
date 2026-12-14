import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, BadgeCheck, Briefcase, CalendarClock, CalendarDays, Car, Check, CheckCircle2, Clock, CreditCard, FileCheck2, Fuel, IdCard, KeyRound, MapPin, MessageCircle, Phone, Plane, Search, ShieldCheck, Sparkles, Tag, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input, Label, NativeSelect, Separator, Textarea } from '@/components/ui/input'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { toast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import { ADDONS, BIZ, CATS, LOCATIONS, PROMOS, STATUS, TIMES, addDays, ageFromIC, carOf, daysOf, db, docSvg, fmtD, fmtDT, icDigits, loc, quote, receiptSvg, rm, today, useDB, waLink } from '@/store'
import { CarArt } from '@/components/CarArt'
import { FileDrop, Logo, PriceLines } from '@/components/shared'

const defaultTrip = () => ({ pickupLoc: 'office', returnLoc: 'office', address: '', pDate: addDays(1), pTime: '10:00', rDate: addDays(3), rTime: '10:00' })
const at = (d, t) => `${d}T${t}`
function tripError(t) {
  const p = at(t.pDate, t.pTime), r = at(t.rDate, t.rTime)
  if (!t.pDate || !t.rDate) return 'Pilih tarikh ambil dan pulang'
  if (new Date(p) < new Date(Date.now() + 2 * 36e5)) return 'Masa ambil perlu sekurang-kurangnya 2 jam dari sekarang'
  if (new Date(r) <= new Date(p)) return 'Masa pulang perlu selepas masa ambil'
  return null
}

function Header() {
  return (
    <header className="sticky top-[44px] z-30 border-b bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
        <Logo />
        <nav className="hidden items-center gap-7 text-sm font-semibold text-muted-foreground md:flex">
          <a href="#kereta" className="hover:text-foreground">Kereta</a>
          <a href="#cara" className="hover:text-foreground">Cara sewa</a>
          <a href="#syarat" className="hover:text-foreground">Syarat</a>
          <a href="#faq" className="hover:text-foreground">Soalan lazim</a>
        </nav>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" className="hidden sm:inline-flex" href="#semak"><Search />Semak tempahan</Button>
          <Button size="sm" href="#kereta">Tempah kereta</Button>
        </div>
      </div>
    </header>
  )
}

function TripFields({ trip, setTrip, dark, compact }) {
  const up = (p) => setTrip((t) => ({ ...t, ...p }))
  const lab = cn('text-xs', dark ? 'text-white/70' : 'text-muted-foreground')
  const sameReturn = trip.returnLoc === trip.pickupLoc
  return (
    <div className="space-y-3">
      <div className={cn('grid gap-3', !compact && 'md:grid-cols-[1.3fr_1fr_1fr]')}>
        <div className="space-y-1.5"><Label htmlFor="t-loc" className={lab}>Lokasi ambil</Label>
          <NativeSelect id="t-loc" value={trip.pickupLoc} onChange={(e) => up({ pickupLoc: e.target.value, returnLoc: sameReturn ? e.target.value : trip.returnLoc })}>{LOCATIONS.map((l) => <option key={l.id} value={l.id}>{l.name}{l.fee ? ` (+${rm(l.fee)})` : ''}</option>)}</NativeSelect></div>
        <div className="space-y-1.5"><Label htmlFor="t-pd" className={lab}>Ambil</Label>
          <div className="grid grid-cols-[1fr_96px] gap-1.5"><Input id="t-pd" type="date" min={today()} value={trip.pDate} onChange={(e) => up({ pDate: e.target.value, rDate: e.target.value >= trip.rDate ? addDays(1, new Date(e.target.value + 'T00:00')) : trip.rDate })} />
            <NativeSelect aria-label="Masa ambil" value={trip.pTime} onChange={(e) => up({ pTime: e.target.value })}>{TIMES.map((t) => <option key={t}>{t}</option>)}</NativeSelect></div></div>
        <div className="space-y-1.5"><Label htmlFor="t-rd" className={lab}>Pulang</Label>
          <div className="grid grid-cols-[1fr_96px] gap-1.5"><Input id="t-rd" type="date" min={trip.pDate} value={trip.rDate} onChange={(e) => up({ rDate: e.target.value })} />
            <NativeSelect aria-label="Masa pulang" value={trip.rTime} onChange={(e) => up({ rTime: e.target.value })}>{TIMES.map((t) => <option key={t}>{t}</option>)}</NativeSelect></div></div>
      </div>
      {compact && <div className="space-y-1.5"><Label htmlFor="t-rloc" className={lab}>Lokasi pulang</Label>
        <NativeSelect id="t-rloc" value={trip.returnLoc} onChange={(e) => up({ returnLoc: e.target.value })}>{LOCATIONS.map((l) => <option key={l.id} value={l.id}>{l.name}{l.fee ? ` (+${rm(l.fee)})` : ''}</option>)}</NativeSelect></div>}
      {(trip.pickupLoc === 'delivery' || trip.returnLoc === 'delivery') && <div className="space-y-1.5"><Label htmlFor="t-addr" className={lab}>Alamat hantar / ambil</Label>
        <Textarea id="t-addr" rows={2} value={trip.address} onChange={(e) => up({ address: e.target.value })} placeholder="No. rumah, jalan, taman, poskod" /></div>}
    </div>
  )
}

function Hero({ trip, setTrip, onSearch }) {
  return (
    <section id="top" className="relative overflow-hidden bg-navy text-white">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,oklch(0.45_0.16_27/.55),transparent_60%)]" />
      <div className="absolute top-24 -right-16 hidden w-[560px] lg:block xl:right-0"><CarArt body="sedan" color="#e5322d" title="Kereta LZR" /></div>
      <div className="relative mx-auto max-w-6xl px-5 pt-16 pb-10 md:pt-24">
        <div className="max-w-xl">
          <Badge className="mb-5 border-white/20 bg-white/10 text-white"><Sparkles />Tempah online 24 jam</Badge>
          <h1 className="text-4xl font-extrabold leading-[1.06] tracking-tight md:text-[56px]">Sewa kereta tanpa leceh.</h1>
          <p className="mt-5 text-lg text-white/75">Pilih tarikh, tengok kereta yang betul-betul ada, tempah dan bayar terus. Kami hantar ke rumah atau airport kalau perlu.</p>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/80">
            <span className="flex items-center gap-2"><ShieldCheck className="size-4 text-sun" />Kereta diservis ikut jadual</span>
            <span className="flex items-center gap-2"><Tag className="size-4 text-sun" />Harga penuh dipapar sebelum bayar</span>
            <span className="flex items-center gap-2"><Plane className="size-4 text-sun" />Hantar ke rumah atau airport</span>
          </div>
        </div>
        <Card className="mt-10 border-white/10 bg-white text-foreground shadow-2xl lg:mt-16">
          <CardContent className="p-4 sm:p-5">
            <form onSubmit={(e) => { e.preventDefault(); onSearch() }} className="grid gap-3 lg:grid-cols-[1fr_auto] lg:items-end">
              <TripFields trip={trip} setTrip={setTrip} />
              <Button size="lg" type="submit" className="lg:mb-0"><Search />Cari kereta</Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </section>
  )
}

function Fleet({ trip, onPick }) {
  const { cars, bookings } = useDB()
  const [cat, setCat] = useState('Semua')
  const err = tripError(trip); const p = at(trip.pDate, trip.pTime), r = at(trip.rDate, trip.rTime)
  const days = err ? 1 : daysOf(p, r)
  const list = useMemo(() => cars.map((c) => ({ c, free: !err && db.isFree(c.id, p, r) }))
    .filter(({ c }) => cat === 'Semua' || c.cat === cat).sort((a, b) => b.free - a.free || a.c.daily - b.c.daily), [cars, bookings, cat, p, r, err])
  const freeCount = list.filter((x) => x.free).length
  return (
    <section id="kereta" className="scroll-mt-28 mx-auto max-w-6xl px-5 py-20">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-[.14em] text-primary">Pilihan kereta</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-navy md:text-4xl">{err ? 'Kereta kami' : `${freeCount} kereta ada untuk tarikh anda`}</h2>
          <p className="mt-2 text-muted-foreground">{err ? err : `${fmtDT(p)} hingga ${fmtDT(r)} · ${days} hari`}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['Semua', ...CATS].map((x) => <Button key={x} size="sm" variant={cat === x ? 'default' : 'outline'} onClick={() => setCat(x)} aria-pressed={cat === x}>{x}</Button>)}
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {list.map(({ c, free }) => {
          const q = !err && quote({ carId: c.id, pickupAt: p, returnAt: r, pickupLoc: trip.pickupLoc, returnLoc: trip.returnLoc })
          return (
            <Card key={c.id} className={cn('flex flex-col overflow-hidden transition', free ? 'hover:-translate-y-0.5 hover:shadow-md' : 'opacity-60')}>
              <div className="relative bg-gradient-to-b from-slate-100 to-white px-6 pt-6"><CarArt body={c.body} color={c.color} title={c.name} className="w-full" />
                <Badge variant="secondary" className="absolute left-3 top-3 bg-white">{c.cat}</Badge></div>
              <CardContent className="flex flex-1 flex-col pt-3">
                <h3 className="text-lg font-bold text-navy">{c.name} <span className="font-medium text-muted-foreground">{c.year}</span></h3>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-muted-foreground">
                  <span className="flex items-center gap-1"><Users className="size-3.5" />{c.seats} tempat duduk</span>
                  <span className="flex items-center gap-1"><Briefcase className="size-3.5" />{c.bags} beg</span>
                  <span className="flex items-center gap-1"><Car className="size-3.5" />{c.trans}</span>
                  <span className="flex items-center gap-1"><Fuel className="size-3.5" />{c.fuel}</span>
                </div>
                <div className="mt-auto flex items-end justify-between gap-3 pt-5">
                  <div><p className="text-2xl font-extrabold text-navy">{rm(c.daily)}<span className="text-sm font-semibold text-muted-foreground"> /hari</span></p>
                    {q && <p className="text-xs text-muted-foreground">Jumlah {rm(q.total)} untuk {q.days} hari{q.longOff ? ` (jimat ${q.longPct}%)` : ''}</p>}</div>
                  <Button disabled={!free} onClick={() => onPick(c.id)}>{free ? 'Pilih' : c.status !== 'active' ? 'Tak tersedia' : 'Penuh'}</Button>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
      <p className="mt-6 text-sm text-muted-foreground">Sewa {BIZ.weekly[0]} hari ke atas dapat diskaun {BIZ.weekly[1]}%, {BIZ.monthly[0]} hari ke atas {BIZ.monthly[1]}%. Deposit keselamatan dibayar masa ambil kereta dan dipulangkan selepas kereta diperiksa.</p>
    </section>
  )
}

function HowItWorks() {
  const steps = [
    [CalendarDays, 'Pilih tarikh & kereta', 'Senarai tunjuk kereta yang betul-betul kosong pada tarikh anda. Tak perlu tunggu reply.'],
    [FileCheck2, 'Upload IC & lesen', 'Ambil gambar IC dan lesen terus dari telefon. Kami semak sebelum sahkan.'],
    [CreditCard, 'Bayar sewa', 'Bayar melalui DuitNow dan upload resit. Pengesahan dihantar melalui WhatsApp.'],
    [KeyRound, 'Ambil kunci, jalan', 'Ambil di pejabat atau kami hantar. Bayar deposit, periksa kereta, terus jalan.'],
  ]
  return (
    <section id="cara" className="scroll-mt-28 border-y bg-secondary/60">
      <div className="mx-auto max-w-6xl px-5 py-20">
        <p className="text-sm font-bold uppercase tracking-[.14em] text-primary">Cara sewa</p>
        <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-navy md:text-4xl">Empat langkah, terus dapat kunci</h2>
        <div className="mt-10 grid gap-8 md:grid-cols-4">
          {steps.map(([I, t, d], i) => (
            <div key={t}>
              <div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-lg bg-white text-primary shadow-sm ring-1 ring-border"><I className="size-5" /></span><span className="text-sm font-bold text-muted-foreground">0{i + 1}</span></div>
              <h3 className="mt-4 font-bold text-navy">{t}</h3><p className="mt-1.5 text-sm text-muted-foreground">{d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

const STEPS = ['Perjalanan', 'Tambahan', 'Pemandu', 'Bayaran']
const emptyDriver = { name: '', ic: '', phone: '', email: '', licence: '', licenceExp: '', docIc: null, docLicence: null, receipt: null, agree: false, notes: '' }

function BookingFlow({ carId, trip: initTrip, onClose, onTrip }) {
  const c = carOf(carId)
  const [step, setStep] = useState(0)
  const [trip, setTrip] = useState(initTrip)
  const [addons, setAddons] = useState([])
  const [promo, setPromo] = useState(''); const [promoIn, setPromoIn] = useState('')
  const [f, setF] = useState(emptyDriver)
  const [done, setDone] = useState(null)
  const up = (p) => setF((x) => ({ ...x, ...p }))
  const p = at(trip.pDate, trip.pTime), r = at(trip.rDate, trip.rTime)
  const tErr = tripError(trip)
  const q = !tErr && quote({ carId, pickupAt: p, returnAt: r, pickupLoc: trip.pickupLoc, returnLoc: trip.returnLoc, addons, promo })
  const needAddr = trip.pickupLoc === 'delivery' || trip.returnLoc === 'delivery'

  const check = (s) => {
    if (s === 0) {
      if (tErr) return tErr
      if (!db.isFree(carId, p, r)) return `${c.name} dah ditempah pada masa ni. Tukar tarikh atau pilih kereta lain.`
      if (needAddr && trip.address.trim().length < 10) return 'Isi alamat penuh untuk hantar atau ambil kereta'
    }
    if (s === 2) {
      const ph = f.phone.replace(/\D/g, ''); const age = ageFromIC(f.ic, new Date(p))
      if (f.name.trim().length < 3) return 'Isi nama penuh seperti dalam IC'
      if (icDigits(f.ic).length !== 12 || age === null) return 'No. IC perlu 12 digit, contoh 900101-10-1234'
      if (age < BIZ.minAge) return `Pemandu perlu berumur ${BIZ.minAge} tahun ke atas`
      if (!/^(60|0)1\d{8,9}$/.test(ph)) return 'No. telefon tak sah'
      if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) return 'E-mel tak sah'
      if (!f.licence.trim()) return 'Isi no. lesen memandu'
      if (!f.licenceExp || f.licenceExp < trip.rDate) return 'Lesen perlu sah sehingga tarikh pulang'
      if (!f.docIc || !f.docLicence) return 'Upload gambar IC dan lesen'
    }
    if (s === 3) {
      if (!f.receipt) return 'Upload resit bayaran'
      if (!f.agree) return 'Sila setuju dengan terma sewa'
    }
    return null
  }
  const next = () => { const e = check(step); if (e) return toast(e); if (step === 0) onTrip(trip); setStep(step + 1) }
  const submit = () => {
    for (const s of [0, 2, 3]) { const e = check(s); if (e) { setStep(s); return toast(e) } }
    const ph = f.phone.replace(/\D/g, '')
    const id = db.add({ carId, pickupAt: p, returnAt: r, pickupLoc: trip.pickupLoc, returnLoc: trip.returnLoc, address: needAddr ? trip.address.trim() : '', addons, promo, q,
      cust: { name: f.name.trim(), ic: icDigits(f.ic), phone: ph.startsWith('0') ? '6' + ph : ph, email: f.email.trim(), licence: f.licence.trim().toUpperCase(), licenceExp: f.licenceExp },
      docs: { ic: f.docIc, licence: f.docLicence }, receipt: f.receipt, notes: f.notes.trim() })
    if (!id) return toast('Storan browser penuh. Tekan "Reset data" kat bar atas dan cuba lagi.')
    setDone({ id, phone: ph })
  }
  const demoFill = () => setF((x) => ({ ...x, name: 'Nurul Izzah binti Ahmad', ic: '960214-10-5528', phone: '012-998 1234', email: 'izzah@contoh.com', licence: 'D960214551', licenceExp: addDays(700),
    docIc: docSvg('ic', 'Nurul Izzah binti Ahmad', '960214-10-5528'), docLicence: docSvg('licence', 'Nurul Izzah binti Ahmad', 'D960214551') }))

  if (done) return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent onClose={onClose} className="text-center sm:max-w-md">
        <CheckCircle2 className="mx-auto size-14 text-emerald-600" />
        <DialogTitle className="mt-3 text-2xl">Tempahan diterima</DialogTitle>
        <p className="mt-2 text-sm text-muted-foreground">Kami semak dokumen dan resit, kemudian sahkan melalui WhatsApp. Biasanya dalam masa 1 jam waktu pejabat.</p>
        <div className="mt-5 grid grid-cols-2 gap-y-2 rounded-lg bg-muted p-4 text-left text-sm">
          <span className="text-muted-foreground">No. tempahan</span><b>{done.id}</b>
          <span className="text-muted-foreground">Kereta</span><b>{c.name}</b>
          <span className="text-muted-foreground">Ambil</span><b>{fmtDT(p)}</b>
          <span className="text-muted-foreground">Pulang</span><b>{fmtDT(r)}</b>
          <span className="text-muted-foreground">Dibayar</span><b>{rm(q.total)}</b>
          <span className="text-muted-foreground">Deposit (masa ambil)</span><b>{rm(q.deposit)}</b>
        </div>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Button variant="whatsapp" href={waLink(BIZ.wa, `Salam, saya dah buat tempahan ${done.id} untuk ${c.name}, ${fmtDT(p)}. Resit dah upload.`)} target="_blank" rel="noopener"><MessageCircle />WhatsApp kami</Button>
          <Button variant="outline" onClick={onClose}>Tutup</Button>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">Demo: tukar ke paparan Owner kat bar atas untuk tengok tempahan ni masuk.</p>
      </DialogContent>
    </Dialog>
  )

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent onClose={onClose} className="p-0 sm:max-w-4xl">
        <div className="grid md:grid-cols-[1fr_300px]">
          <div className="min-w-0 p-5 sm:p-6">
            <DialogTitle className="pr-8">Tempah {c.name}</DialogTitle>
            <ol className="mt-4 flex gap-1.5">
              {STEPS.map((s, i) => <li key={s} className="flex-1"><button type="button" disabled={i > step} onClick={() => setStep(i)} className="w-full text-left"><span className={cn('block h-1.5 rounded-full', i <= step ? 'bg-primary' : 'bg-muted')} /><span className={cn('mt-1.5 block text-xs font-semibold', i === step ? 'text-foreground' : 'text-muted-foreground')}>{i + 1}. {s}</span></button></li>)}
            </ol>

            <div className="mt-6 min-h-[300px]">
              {step === 0 && <TripFields trip={trip} setTrip={setTrip} compact />}

              {step === 1 && <div className="space-y-3">
                {ADDONS.map((a) => { const on = addons.includes(a.id); return (
                  <label key={a.id} className={cn('flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition', on ? 'border-primary bg-accent' : 'hover:bg-muted')}>
                    <input type="checkbox" className="mt-0.5 size-4 accent-primary" checked={on} onChange={() => setAddons(on ? addons.filter((x) => x !== a.id) : [...addons, a.id])} />
                    <span className="flex-1 text-sm"><b>{a.name}</b><span className="block text-xs text-muted-foreground">{a.desc}</span></span>
                    <span className="text-sm font-semibold">{rm(a.price)}<span className="text-xs font-normal text-muted-foreground">/{a.per === 'day' ? 'hari' : 'sewa'}</span></span>
                  </label>) })}
                <div className="pt-2"><Label htmlFor="b-promo" className="text-xs text-muted-foreground">Kod promo</Label>
                  <div className="mt-1.5 flex gap-2"><Input id="b-promo" value={promoIn} onChange={(e) => setPromoIn(e.target.value)} placeholder="Contoh: LZR10" className="max-w-48 uppercase" />
                    <Button variant="outline" onClick={() => { const k = promoIn.trim().toUpperCase(); if (PROMOS[k]) { setPromo(k); toast(`${PROMOS[k].label} digunakan`) } else { setPromo(''); toast('Kod promo tak sah') } }}>Guna</Button></div>
                  <p className="mt-1.5 text-xs text-muted-foreground">Demo: cuba kod LZR10</p></div>
              </div>}

              {step === 2 && <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field id="d-name" label="Nama penuh (seperti IC)"><Input id="d-name" value={f.name} onChange={(e) => up({ name: e.target.value })} autoComplete="name" /></Field>
                  <Field id="d-ic" label="No. IC"><Input id="d-ic" value={f.ic} onChange={(e) => up({ ic: e.target.value })} inputMode="numeric" placeholder="900101-10-1234" /></Field>
                  <Field id="d-ph" label="No. WhatsApp"><Input id="d-ph" value={f.phone} onChange={(e) => up({ phone: e.target.value })} inputMode="tel" autoComplete="tel" placeholder="012-345 6789" /></Field>
                  <Field id="d-em" label="E-mel (pilihan)"><Input id="d-em" type="email" value={f.email} onChange={(e) => up({ email: e.target.value })} autoComplete="email" /></Field>
                  <Field id="d-lic" label="No. lesen memandu"><Input id="d-lic" value={f.licence} onChange={(e) => up({ licence: e.target.value })} /></Field>
                  <Field id="d-lexp" label="Lesen tamat pada"><Input id="d-lexp" type="date" min={trip.rDate} value={f.licenceExp} onChange={(e) => up({ licenceExp: e.target.value })} /></Field>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <FileDrop id="d-docic" label="Gambar IC (depan)" hint="JPG atau PNG" value={f.docIc} onFile={(img, err) => (img ? up({ docIc: img }) : toast(err))} />
                  <FileDrop id="d-doclic" label="Gambar lesen memandu" hint="JPG atau PNG" value={f.docLicence} onFile={(img, err) => (img ? up({ docLicence: img }) : toast(err))} />
                </div>
                <Field id="d-notes" label="Nota (pilihan)"><Input id="d-notes" value={f.notes} onChange={(e) => up({ notes: e.target.value })} placeholder="No. penerbangan, permintaan khas..." /></Field>
                <button type="button" className="text-xs font-semibold text-primary hover:underline" onClick={demoFill}>Demo: isi contoh maklumat pemandu</button>
              </div>}

              {step === 3 && q && <div className="space-y-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="grid size-36 shrink-0 place-items-center rounded-lg border-2 border-dashed bg-muted/50 p-3 text-center text-xs text-muted-foreground">QR DuitNow<br />LZR Car Rental<br />diletak di sini</div>
                  <div className="text-sm"><p className="text-muted-foreground">Bayar jumlah sewa</p><p className="text-3xl font-extrabold text-navy">{rm(q.total)}</p><p className="mt-1 text-muted-foreground">Deposit keselamatan {rm(q.deposit)} dibayar masa ambil kereta, dipulangkan selepas kereta diperiksa.</p></div>
                </div>
                <FileDrop id="d-rcpt" label="Upload resit bayaran" hint="Screenshot resit DuitNow atau bank" value={f.receipt} onFile={(img, err) => (img ? up({ receipt: img }) : toast(err))} onDemo={() => up({ receipt: receiptSvg('DEMO', rm(q.total)) })} />
                <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-0.5 size-4 accent-primary" checked={f.agree} onChange={(e) => up({ agree: e.target.checked })} />
                  <span>Saya setuju dengan <a href="#syarat" onClick={onClose} className="font-semibold text-primary hover:underline">syarat sewa</a>, termasuk caj lewat {rm(BIZ.lateFeePerHour)} sejam dan minyak dipulangkan pada paras sama.</span></label>
              </div>}
            </div>

            <div className="mt-6 flex items-center justify-between gap-2 border-t pt-4">
              {step > 0 ? <Button variant="ghost" onClick={() => setStep(step - 1)}><ArrowLeft />Kembali</Button> : <span />}
              <div className="flex items-center gap-3">
                {q && <span className="text-right text-sm md:hidden"><span className="block text-xs text-muted-foreground">Jumlah</span><b>{rm(q.total)}</b></span>}
                {step < 3 ? <Button onClick={next}>Seterusnya<ArrowRight /></Button> : <Button onClick={submit}><Check />Hantar tempahan</Button>}
              </div>
            </div>
          </div>

          <aside className="hidden border-l bg-muted/40 p-6 md:block">
            <CarArt body={c.body} color={c.color} title={c.name} className="w-full" />
            <p className="mt-2 font-bold text-navy">{c.name} {c.year}</p>
            <p className="text-xs text-muted-foreground">{c.seats} tempat duduk · {c.bags} beg · {c.trans}</p>
            <Separator className="my-4" />
            {q ? <>
              <div className="space-y-1 text-xs text-muted-foreground">
                <p className="flex gap-2"><CalendarClock className="size-3.5 shrink-0" />{fmtDT(p)}<br />hingga {fmtDT(r)}</p>
                <p className="flex gap-2"><MapPin className="size-3.5 shrink-0" />{loc(trip.pickupLoc).name}{trip.returnLoc !== trip.pickupLoc && ` → ${loc(trip.returnLoc).name}`}</p>
              </div>
              <Separator className="my-4" />
              <PriceLines q={q} className="text-xs" />
              <Separator className="my-4" />
              <div className="flex justify-between text-lg font-extrabold text-navy"><span>Jumlah</span><span>{rm(q.total)}</span></div>
              <p className="mt-1 text-xs text-muted-foreground">+ deposit {rm(q.deposit)} masa ambil (dipulangkan)</p>
            </> : <p className="text-sm text-muted-foreground">{tErr}</p>}
          </aside>
        </div>
      </DialogContent>
    </Dialog>
  )
}
const Field = ({ id, label, children }) => <div className="space-y-1.5"><Label htmlFor={id} className="text-xs text-muted-foreground">{label}</Label>{children}</div>

function Terms() {
  const items = [
    [IdCard, `Umur ${BIZ.minAge} tahun ke atas`, 'Dengan IC Malaysia atau pasport yang sah.'],
    [BadgeCheck, 'Lesen kompeten yang sah', 'Lesen P tidak diterima. Lesen mesti sah sepanjang tempoh sewa.'],
    [ShieldCheck, 'Deposit keselamatan', `Antara ${rm(10000)} hingga ${rm(50000)} ikut kereta, dipulangkan selepas kereta diperiksa.`],
    [Fuel, 'Minyak paras sama', `Pulangkan dengan paras minyak yang sama. Kekurangan ${rm(BIZ.fuelFeePerBar)} bagi setiap 1/8 tangki.`],
    [Clock, 'Pulang tepat masa', `Lewat lebih ${BIZ.graceMins} minit dicaj ${rm(BIZ.lateFeePerHour)} sejam. WhatsApp kami kalau nak sambung.`],
    [Phone, 'Kemalangan atau rosak', 'Hubungi kami serta-merta. Perlindungan CDW hadkan caj kerosakan anda kepada RM500.'],
  ]
  return (
    <section id="syarat" className="scroll-mt-28 bg-navy text-white">
      <div className="mx-auto max-w-6xl px-5 py-20">
        <p className="text-sm font-bold uppercase tracking-[.14em] text-sun">Syarat sewa</p>
        <h2 className="mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">Apa yang anda perlu tahu</h2>
        <div className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(([I, t, d]) => <div key={t} className="flex gap-4"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-white/10 text-sun"><I className="size-5" /></span><div><h3 className="font-bold">{t}</h3><p className="mt-1 text-sm text-white/70">{d}</p></div></div>)}
        </div>
        <p className="mt-10 text-xs text-white/50">Syarat di atas ialah contoh untuk demo dan akan diganti dengan syarat sebenar LZR.</p>
      </div>
    </section>
  )
}

const STAGES = [['pending', 'Tempahan diterima'], ['confirmed', 'Disahkan'], ['ongoing', 'Kereta diambil'], ['returned', 'Selesai']]
function Lookup() {
  useDB()
  const [id, setId] = useState(''); const [ph, setPh] = useState(''); const [res, setRes] = useState(undefined)
  const find = (e) => { e.preventDefault(); setRes(db.find(id, ph) || null) }
  const b = res && db.get().bookings.find((x) => x.id === res.id)
  const idx = b ? STAGES.findIndex(([s]) => s === b.status) : -1
  const demo = db.get().bookings.find((x) => x.status === 'confirmed' && x.pickupAt > today())
  return (
    <section id="semak" className="scroll-mt-28 mx-auto max-w-3xl px-5 py-20">
      <h2 className="text-center text-3xl font-extrabold tracking-tight text-navy">Semak tempahan</h2>
      <p className="mt-2 text-center text-muted-foreground">Masukkan no. tempahan dan no. telefon yang digunakan masa tempah.</p>
      <form onSubmit={find} className="mx-auto mt-6 grid max-w-xl gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <Input aria-label="No. tempahan" value={id} onChange={(e) => setId(e.target.value)} placeholder="LZR2501" className="uppercase" />
        <Input aria-label="No. telefon" value={ph} onChange={(e) => setPh(e.target.value)} inputMode="tel" placeholder="012-345 6789" />
        <Button type="submit"><Search />Semak</Button>
      </form>
      {res === null && <p className="mt-6 text-center text-sm text-destructive">Tempahan tak dijumpai. Semak semula no. tempahan dan telefon.</p>}
      {b && <Card className="mt-6"><CardContent>
        <div className="flex flex-wrap items-center gap-3"><b className="text-lg text-navy">{b.id}</b><Badge variant={b.status}>{STATUS[b.status]}</Badge><span className="ml-auto text-sm text-muted-foreground">{carOf(b.carId).name}</span></div>
        <p className="mt-1 text-sm text-muted-foreground">{fmtDT(b.pickupAt)} hingga {fmtDT(b.returnAt)}</p>
        {b.status === 'cancelled' ? <p className="mt-5 text-sm">Tempahan ni telah dibatalkan. WhatsApp kami untuk maklumat lanjut.</p> :
          <ol className="mt-6 grid grid-cols-4 gap-2">{STAGES.map(([s, l], i) => <li key={s} className="text-center"><span className={cn('mx-auto grid size-8 place-items-center rounded-full border-2 text-xs font-bold', i <= idx ? 'border-primary bg-primary text-white' : 'bg-white text-muted-foreground')}>{i < idx || b.status === 'returned' ? <Check className="size-4" /> : i + 1}</span><span className={cn('mt-2 block text-xs font-semibold', i <= idx ? 'text-foreground' : 'text-muted-foreground')}>{l}</span></li>)}</ol>}
      </CardContent></Card>}
      {demo && <p className="mt-4 text-center text-xs text-muted-foreground">Demo: cuba <button type="button" className="font-semibold text-primary hover:underline" onClick={() => { setId(demo.id); setPh('0' + demo.cust.phone.slice(2)) }}>{demo.id} dengan telefon 0{demo.cust.phone.slice(2)}</button></p>}
    </section>
  )
}

function Faq() {
  const q = [
    ['Boleh ambil kereta di luar waktu pejabat?', `Waktu operasi ${BIZ.hours.toLowerCase()}. Di luar waktu ni, WhatsApp kami dulu untuk atur.`],
    ['Bayar macam mana?', 'Sewa dibayar penuh melalui DuitNow masa tempah. Deposit keselamatan dibayar tunai atau DuitNow masa ambil kereta.'],
    ['Bila deposit dipulangkan?', 'Selepas kereta diperiksa masa pulang, biasanya hari yang sama. Caj lewat, minyak atau kerosakan ditolak dari deposit.'],
    ['Boleh sambung sewa?', 'Boleh, WhatsApp kami sebelum masa pulang. Kalau kereta tak ditempah orang lain, kami sambung terus.'],
    ['Boleh bawa ke luar negeri?', 'Sewa untuk Semenanjung Malaysia sahaja. Untuk Singapura atau Thailand, hubungi kami dulu.'],
  ]
  return (
    <section id="faq" className="scroll-mt-28 border-t bg-secondary/40">
      <div className="mx-auto max-w-3xl px-5 py-20">
        <h2 className="text-center text-3xl font-extrabold tracking-tight text-navy">Soalan lazim</h2>
        <div className="mt-8 divide-y rounded-xl border bg-white">
          {q.map(([t, a]) => <details key={t} className="group p-5"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">{t}<span className="text-xl leading-none text-primary transition group-open:rotate-45">+</span></summary><p className="mt-3 text-sm text-muted-foreground">{a}</p></details>)}
        </div>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="bg-navy text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 md:flex-row md:items-center md:justify-between">
        <div><Logo light /><p className="mt-3 text-sm text-white/60">Sewa kereta harian, mingguan dan bulanan.</p></div>
        <div className="space-y-1.5 text-sm text-white/70">
          <p className="flex items-center gap-2"><Clock className="size-4" />{BIZ.hours}</p>
          <p className="flex items-center gap-2"><Phone className="size-4" /><a className="hover:text-white" href={waLink(BIZ.wa, 'Salam, nak tanya pasal sewa kereta')} target="_blank" rel="noopener">WhatsApp kami</a></p>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/50">© {new Date().getFullYear()} {BIZ.name}</div>
    </footer>
  )
}

export default function Customer() {
  const [trip, setTrip] = useState(defaultTrip)
  const [pick, setPick] = useState(null)
  const search = () => { const e = tripError(trip); if (e) return toast(e); document.getElementById('kereta')?.scrollIntoView({ behavior: 'smooth' }) }
  return (<>
    <Header /><Hero trip={trip} setTrip={setTrip} onSearch={search} /><Fleet trip={trip} onPick={setPick} /><HowItWorks /><Terms /><Lookup /><Faq /><Footer />
    {pick && <BookingFlow carId={pick} trip={trip} onTrip={setTrip} onClose={() => setPick(null)} />}
    <a href={waLink(BIZ.wa, 'Salam, nak tanya pasal sewa kereta')} target="_blank" rel="noopener" aria-label="WhatsApp kami"
      className="fixed right-4 bottom-6 z-30 grid size-14 place-items-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-105"><MessageCircle className="size-7" /></a>
  </>)
}
