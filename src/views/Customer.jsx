import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, BadgePercent, Ban, Briefcase, CalendarClock, CalendarDays, Car, Check, CheckCircle2, Cigarette, Clock, FileCheck2, Fuel, Gauge, GraduationCap, KeyRound, MapPin, Sparkles, Wrench, MessageCircle, Phone, Search, Truck, Users, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input, Label, NativeSelect, Separator, Textarea } from '@/components/ui/input'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { toast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import { BIZ, CATS, LOCATIONS, STATUS, TIMES, addDays, carOf, db, docSvg, fmtD, fmtDT, fmtDays, icDigits, ageFromIC, normPhone, quote, receiptSvg, rm, today, useDB, validPhone, waLink } from '@/store'
import { CarArt, CarPic } from '@/components/CarArt'
import { FileDrop, Logo, PriceLines } from '@/components/shared'
import { TERMS } from '@/components/ops'
import { ABOUT, FAQ, MODELS } from '@/content'

const ask = (t = 'Salam, nak tanya pasal sewa kereta') => waLink(BIZ.wa, t)
const defaultTrip = () => ({ loc: 'office', address: '', destination: '', pDate: addDays(1), pTime: '10:00', rDate: addDays(3), rTime: '10:00' })
const at = (d, t) => `${d}T${t}`
function tripError(t) {
  const p = at(t.pDate, t.pTime), r = at(t.rDate, t.rTime)
  if (!t.pDate || !t.rDate) return 'Pilih tarikh ambil dan pulang'
  if (new Date(p) < new Date(Date.now() + 2 * 36e5)) return 'Masa ambil perlu sekurang-kurangnya 2 jam dari sekarang'
  if (new Date(r) <= new Date(p)) return 'Masa pulang perlu selepas masa ambil'
  return null
}
const req = (carId, t) => ({ carId, pickupAt: at(t.pDate, t.pTime), returnAt: at(t.rDate, t.rTime), pickupLoc: t.loc, returnLoc: t.loc })

function Header() {
  return (
    <header className="sticky top-[44px] z-30 border-b bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
        <Logo />
        <nav className="hidden items-center gap-7 text-sm font-semibold text-muted-foreground md:flex">
          <a href="#kereta" className="hover:text-foreground">Kereta</a>
          <a href="#kenapa" className="hover:text-foreground">Kenapa LZR</a>
          <a href="#cara" className="hover:text-foreground">Cara sewa</a>
          <a href="#syarat" className="hover:text-foreground">Terma</a>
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

function TripFields({ trip, setTrip, full, idp = 't' }) {
  const up = (p) => setTrip((t) => ({ ...t, ...p }))
  const lab = 'text-xs text-muted-foreground'
  return (
    <div className="space-y-3">
      <div className={cn('grid gap-3', !full && 'md:grid-cols-[1.2fr_1fr_1fr]')}>
        <div className="space-y-1.5"><Label htmlFor={`${idp}-loc`} className={lab}>Ambil kereta</Label>
          <NativeSelect id={`${idp}-loc`} value={trip.loc} onChange={(e) => up({ loc: e.target.value })}>{LOCATIONS.map((l) => <option key={l.id} value={l.id}>{l.name}{l.note ? ` (${l.note.toLowerCase()})` : ''}</option>)}</NativeSelect></div>
        <div className="space-y-1.5"><Label htmlFor={`${idp}-pd`} className={lab}>Tarikh & masa ambil</Label>
          <div className="grid grid-cols-[1fr_96px] gap-1.5"><Input id={`${idp}-pd`} type="date" min={today()} value={trip.pDate} onChange={(e) => up({ pDate: e.target.value, rDate: e.target.value > trip.rDate ? e.target.value : trip.rDate })} />
            <NativeSelect aria-label="Masa ambil" value={trip.pTime} onChange={(e) => up({ pTime: e.target.value })}>{TIMES.map((t) => <option key={t}>{t}</option>)}</NativeSelect></div></div>
        <div className="space-y-1.5"><Label htmlFor={`${idp}-rd`} className={lab}>Tarikh & masa pulang</Label>
          <div className="grid grid-cols-[1fr_96px] gap-1.5"><Input id={`${idp}-rd`} type="date" min={trip.pDate} value={trip.rDate} onChange={(e) => up({ rDate: e.target.value })} />
            <NativeSelect aria-label="Masa pulang" value={trip.rTime} onChange={(e) => up({ rTime: e.target.value })}>{TIMES.map((t) => <option key={t}>{t}</option>)}</NativeSelect></div></div>
      </div>
      {trip.loc === 'delivery' && <div className="space-y-1.5"><Label htmlFor={`${idp}-addr`} className={lab}>Tempat hantar</Label>
        <Textarea id={`${idp}-addr`} rows={2} value={trip.address} onChange={(e) => up({ address: e.target.value })} placeholder="Alamat rumah, kolej kediaman atau lokasi" />
        <p className="text-xs text-muted-foreground">Caj hantar berlainan ikut kawasan. Kami maklumkan jumlahnya melalui WhatsApp.</p></div>}
      {full && <div className="space-y-1.5"><Label htmlFor={`${idp}-dest`} className={lab}>Destinasi</Label>
        <Input id={`${idp}-dest`} value={trip.destination} onChange={(e) => up({ destination: e.target.value })} placeholder="Contoh: balik kampung, Ipoh" /></div>}
    </div>
  )
}

function Hero({ trip, setTrip, onSearch }) {
  return (
    <section id="top" className="relative overflow-hidden bg-navy text-white">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,oklch(0.5_0.19_27/.45),transparent_55%)]" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/30 to-transparent" />
      <div className="relative mx-auto max-w-6xl px-5 pt-14 pb-10 md:pt-20">
        <div className="grid items-center gap-8 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <Badge className="mb-5 border-white/20 bg-white/10 text-white"><MapPin />Puncak Alam & kawasan sekitar</Badge>
            <h1 className="text-4xl font-extrabold leading-[1.04] tracking-tight md:text-[58px]">Kereta sewa <span className="text-[oklch(0.68_0.2_27)]">Puncak Alam.</span></h1>
            <p className="mt-5 max-w-lg text-lg text-white/75">Sewa {MODELS} di Bandar Puncak Alam. Tengok kereta yang kosong ikut tarikh, tempah online dan upload dokumen terus dari telefon.</p>
            <div className="mt-7 flex flex-wrap gap-2">
              {[[Gauge, 'Unlimited KM'], [Wallet, `Deposit ${rm(BIZ.deposit)} sahaja`], [BadgePercent, 'Lebih hari, lebih murah'], [GraduationCap, 'Pelajar dialu-alukan']].map(([I, t]) => (
                <span key={t} className="flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[.06] px-3 py-1.5 text-[13px] font-medium text-white/90 sm:gap-2 sm:px-3.5 sm:text-sm"><I className="size-4 text-sun" />{t}</span>
              ))}
            </div>
          </div>
          <div className="relative hidden md:block" aria-hidden="true">
            <div className="absolute inset-x-6 top-1/2 h-40 -translate-y-1/2 rounded-full bg-[oklch(0.56_0.21_27/.35)] blur-3xl" />
            <div className="absolute right-0 top-[50%] w-[34%] space-y-2.5">
              {[100, 72, 88].map((w, i) => <div key={i} className="ml-auto h-2.5 -skew-x-[30deg] rounded-sm bg-[oklch(0.6_0.21_27)]" style={{ width: `${w}%`, opacity: 0.85 - i * 0.22, marginRight: `${i * 6}%` }} />)}
            </div>
            <CarArt body="sedan" color="#e11d2a" title="Kereta LZR" className="relative w-[86%] drop-shadow-2xl" />
            <div className="absolute -top-6 right-0 flex items-center gap-3 rounded-xl bg-white px-4 py-3 text-navy shadow-xl">
              <span className="grid size-9 place-items-center rounded-lg bg-emerald-50 text-emerald-600"><CheckCircle2 className="size-5" /></span>
              <div className="text-sm leading-tight"><p className="font-bold">Deposit {rm(BIZ.deposit)}</p><p className="text-xs text-muted-foreground">Dipulangkan dalam {BIZ.refundDays} hari bekerja</p></div>
            </div>
          </div>
        </div>
        <Card className="mt-10 border-white/10 bg-white text-foreground shadow-2xl lg:mt-14">
          <CardContent className="p-4 sm:p-5">
            <form onSubmit={(e) => { e.preventDefault(); onSearch() }} className="grid gap-3 lg:grid-cols-[1fr_auto] lg:items-end">
              <TripFields trip={trip} setTrip={setTrip} idp="s" />
              <Button size="lg" type="submit"><Search />Cari kereta</Button>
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
  const list = useMemo(() => cars.map((c) => ({ c, free: !err && db.isFree(c.id, p, r) }))
    .filter(({ c }) => cat === 'Semua' || c.cat === cat).sort((a, b) => b.free - a.free || a.c.daily - b.c.daily), [cars, bookings, cat, p, r, err])
  const avail = err ? list : list.filter((x) => x.free), taken = err ? [] : list.filter((x) => !x.free)
  const freeCount = avail.length
  const days = !err && fmtDays(quote(req(cars[0].id, trip)))
  return (
    <section id="kereta" className="scroll-mt-28 mx-auto max-w-6xl px-5 py-20">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-[.14em] text-primary">Pilihan kereta</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-navy md:text-4xl">{err ? 'Kereta kami' : `${freeCount} kereta ada untuk tarikh anda`}</h2>
          <p className="mt-2 text-muted-foreground">{err || `${fmtDT(p)} hingga ${fmtDT(r)} · ${days}`}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['Semua', ...CATS.filter((x) => cars.some((c) => c.cat === x))].map((x) => <Button key={x} size="sm" variant={cat === x ? 'default' : 'outline'} onClick={() => setCat(x)} aria-pressed={cat === x}>{x}</Button>)}
        </div>
      </div>
      {!avail.length && <p className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">Tiada kereta {cat === 'Semua' ? '' : cat + ' '}kosong pada tarikh ni. Cuba tukar tarikh, atau <a className="font-semibold text-primary underline" href={ask(`Salam, ada kereta kosong ${fmtDT(p)} hingga ${fmtDT(r)}?`)} target="_blank" rel="noopener">tanya kami di WhatsApp</a>.</p>}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {avail.map(({ c }) => {
          const q = !err && quote(req(c.id, trip))
          return (
            <Card key={c.id} className="group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg">
              <div className={cn('relative grid aspect-[16/10] place-items-center overflow-hidden', !c.photo && 'bg-[radial-gradient(ellipse_at_50%_85%,#e2e8f0,#f8fafc_70%)] px-6 pt-6')}>
                {c.photo ? <img src={c.photo} alt={`Sewa ${c.name} Puncak Alam`} loading="lazy" className="size-full object-cover transition duration-300 group-hover:scale-[1.03]" />
                  : <CarArt body={c.body} color={c.color} title={c.name} className="w-full transition duration-300 group-hover:scale-[1.03]" />}
                <Badge variant="secondary" className="absolute left-3 top-3 bg-white">{c.cat}</Badge>
                {!err && <Badge variant="ok" className="absolute right-3 top-3"><Check />Kosong</Badge>}
              </div>
              <CardContent className="flex flex-1 flex-col pt-4">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-lg font-bold text-navy">{c.name} <span className="font-medium text-muted-foreground">{c.year}</span></h3>
                  <p className="shrink-0 text-lg font-extrabold text-navy">{rm(c.daily)}<span className="text-xs font-semibold text-muted-foreground">/hari</span></p>
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-muted-foreground">
                  <span className="flex items-center gap-1"><Users className="size-3.5" />{c.seats} orang</span>
                  <span className="flex items-center gap-1"><Briefcase className="size-3.5" />{c.bags} beg</span>
                  <span className="flex items-center gap-1"><Car className="size-3.5" />{c.trans}</span>
                  <span className="flex items-center gap-1"><Clock className="size-3.5" />½ hari {rm(c.half)}</span>
                </div>
                <div className="mt-auto pt-5">
                  <div className="flex items-center justify-between gap-3 rounded-lg bg-secondary/70 py-2 pl-3 pr-2">
                    <div className="leading-tight">{q ? <><p className="text-xs text-muted-foreground">Jumlah {fmtDays(q)}{q.discount > 0 && <span className="ml-1.5 font-semibold text-emerald-700">jimat {rm(q.discount)}</span>}</p><p className="text-lg font-extrabold text-navy">{rm(q.total)}</p></> : <p className="text-sm text-muted-foreground">Pilih tarikh untuk harga</p>}</div>
                    <Button onClick={() => onPick(c.id)}>Pilih<ArrowRight /></Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
      {taken.length > 0 && (
        <div className="mt-10">
          <h3 className="text-sm font-bold text-navy">Tak kosong pada tarikh ni <span className="font-medium text-muted-foreground">({taken.length})</span></h3>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {taken.map(({ c }) => (
              <div key={c.id} className="flex items-center gap-3 rounded-xl border bg-white p-2.5 pr-3">
                <CarPic car={c} className="w-20 shrink-0 opacity-60 grayscale-[.4]" photoClass="h-12 w-20 shrink-0 opacity-60 grayscale" />
                <div className="min-w-0 flex-1 leading-tight"><p className="truncate text-sm font-semibold text-navy">{c.name}</p><p className="text-xs text-muted-foreground">{rm(c.daily)}/hari</p></div>
                <span className="text-xs font-semibold text-muted-foreground">{c.status !== 'active' ? 'Servis' : 'Penuh'}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      <p className="mt-6 text-sm text-muted-foreground">Semua kereta unlimited KM. Separuh hari: sampai 12 jam. Lebih hari, lebih murah: diskaun {BIZ.longStay[1][1]}% untuk {BIZ.longStay[1][0]} hari ke atas, {BIZ.longStay[0][1]}% untuk {BIZ.longStay[0][0]} hari ke atas. Deposit {rm(BIZ.deposit)} dikembalikan dalam {BIZ.refundDays} hari bekerja selepas kereta dipulangkan. Harga dan diskaun ialah contoh untuk demo.</p>
    </section>
  )
}

function WhyLZR() {
  const pts = [
    [Gauge, 'Unlimited KM', 'Tiada had jarak. Balik kampung, outstation atau ulang-alik kampus, harga sama.'],
    [Wrench, 'Kereta servis on time', 'Setiap kereta diservis ikut jadual dan diperiksa sebelum diserahkan.'],
    [Sparkles, 'Kebanyakan kereta baru', `${MODELS}, kebanyakannya model terkini.`],
    [Wallet, 'Deposit rendah', `Deposit ${rm(BIZ.deposit)} sahaja, dipulangkan dalam ${BIZ.refundDays} hari bekerja.`],
    [BadgePercent, 'Lebih hari, lebih murah', `Diskaun ${BIZ.longStay[1][1]}% untuk ${BIZ.longStay[1][0]} hari ke atas dan ${BIZ.longStay[0][1]}% untuk ${BIZ.longStay[0][0]} hari ke atas.`],
    [Truck, 'Hantar ke lokasi anda', 'Ambil sendiri di Bandar Puncak Alam atau kami hantar ke rumah dan kolej kediaman.'],
  ]
  return (
    <section id="kenapa" className="scroll-mt-28 mx-auto max-w-6xl px-5 py-20">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <p className="text-sm font-bold uppercase tracking-[.14em] text-primary">Kenapa LZR</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-navy md:text-4xl">Sewa kereta murah di Puncak Alam</h2>
          <p className="mt-4 text-muted-foreground">{ABOUT}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button href="#kereta">Tengok kereta kosong<ArrowRight /></Button>
            <Button variant="whatsapp" href={ask()} target="_blank" rel="noopener"><MessageCircle />WhatsApp {BIZ.phone}</Button>
          </div>
        </div>
        <ul className="grid gap-x-6 gap-y-7 sm:grid-cols-2">
          {pts.map(([I, t, d]) => (
            <li key={t} className="flex gap-3.5">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><I className="size-5" /></span>
              <div><h3 className="font-bold text-navy">{t}</h3><p className="mt-1 text-sm text-muted-foreground">{d}</p></div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function HowItWorks() {
  const steps = [
    [CalendarDays, 'Pilih tarikh & kereta', 'Senarai tunjuk kereta yang betul-betul kosong pada tarikh anda.'],
    [FileCheck2, 'Isi maklumat & dokumen', 'Upload IC, lesen dan bil air atau api. Pelajar tambah kad pelajar.'],
    [Wallet, `Bayar deposit ${rm(BIZ.deposit)}`, 'Transfer DuitNow dan upload resit. Kami sahkan melalui WhatsApp.'],
    [KeyRound, 'Bayar sewa, ambil kunci', 'Pembayaran dan dokumen clear, terus dapat kunci. Atau kami hantar ke lokasi anda.'],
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

const STEPS = ['Perjalanan', 'Penyewa', 'Dokumen', 'Deposit']
const RELS = ['Bapa', 'Ibu', 'Suami', 'Isteri', 'Adik-beradik', 'Saudara', 'Kawan']
const emptyDriver = { name: '', ic: '', phone: '', address: '', emName: '', emRel: 'Bapa', emPhone: '', licence: '', licenceExp: '', student: false, notes: '', docIc: null, docLicence: null, docBill: null, docStudent: null, receipt: null, agree: false }

function BookingFlow({ carId, trip: initTrip, onClose, onTrip }) {
  const c = carOf(carId)
  const [step, setStep] = useState(0)
  const [trip, setTrip] = useState(initTrip)
  const [f, setF] = useState(emptyDriver)
  const [done, setDone] = useState(null)
  const up = (p) => setF((x) => ({ ...x, ...p }))
  const tErr = tripError(trip); const R = req(carId, trip)
  const q = !tErr && quote(R)

  const check = (s) => {
    if (s === 0) {
      if (tErr) return tErr
      if (!db.isFree(carId, R.pickupAt, R.returnAt)) return `${c.name} dah ditempah pada masa ni. Tukar tarikh atau pilih kereta lain.`
      if (trip.loc === 'delivery' && trip.address.trim().length < 10) return 'Isi tempat hantar dengan lengkap'
      if (trip.destination.trim().length < 3) return 'Isi destinasi perjalanan'
    }
    if (s === 1) {
      if (f.name.trim().length < 3) return 'Isi nama penuh seperti dalam IC'
      if (icDigits(f.ic).length !== 12 || ageFromIC(f.ic) === null) return 'No. IC perlu 12 digit, contoh 900101-10-1234'
      if (!validPhone(f.phone)) return 'No. telefon tak sah'
      if (f.address.trim().length < 10) return 'Isi alamat penuh'
      if (f.emName.trim().length < 3) return 'Isi nama untuk dihubungi masa kecemasan'
      if (!validPhone(f.emPhone)) return 'No. telefon kecemasan tak sah'
      if (normPhone(f.emPhone) === normPhone(f.phone)) return 'No. kecemasan perlu nombor orang lain'
      if (!f.licence.trim()) return 'Isi no. lesen memandu'
      if (!f.licenceExp || f.licenceExp < trip.rDate) return 'Lesen perlu sah sehingga tarikh pulang'
    }
    if (s === 2) {
      if (!f.docIc || !f.docLicence || !f.docBill) return 'Upload IC, lesen dan bil air atau api'
      if (f.student && !f.docStudent) return 'Upload kad pelajar'
    }
    if (s === 3) {
      if (!f.receipt) return `Upload resit deposit ${rm(BIZ.deposit)}`
      if (!f.agree) return 'Sila setuju dengan terma sewa'
    }
    return null
  }
  const next = () => { const e = check(step); if (e) return toast.error(e); if (step === 0) onTrip(trip); setStep(step + 1) }
  const submit = () => {
    for (const s of [0, 1, 2, 3]) { const e = check(s); if (e) { setStep(s); return toast.error(e) } }
    const id = db.add({ ...R, deliveryFee: null, address: trip.loc === 'delivery' ? trip.address.trim() : '', destination: trip.destination.trim(), q,
      cust: { name: f.name.trim(), ic: icDigits(f.ic), phone: normPhone(f.phone), address: f.address.trim(), emName: f.emName.trim(), emRel: f.emRel, emPhone: normPhone(f.emPhone), licence: f.licence.trim().toUpperCase(), licenceExp: f.licenceExp, student: f.student },
      docs: { ic: f.docIc, licence: f.docLicence, bill: f.docBill, student: f.student ? f.docStudent : null }, receipt: f.receipt, notes: f.notes.trim() })
    if (!id) return toast.error('Storan browser penuh. Tekan "Reset data" kat bar atas dan cuba lagi.')
    setDone({ id })
  }
  const demoFill = () => setF((x) => ({ ...x, name: 'Nurul Izzah binti Ahmad', ic: '030214-10-5528', phone: '012-998 1234', address: 'Kolej Kediaman Pelajar, Puncak Alam', emName: 'Ahmad bin Salleh', emRel: 'Bapa', emPhone: '013-221 9087', licence: 'D030214551', licenceExp: addDays(700), student: true }))
  const demoDocs = () => setF((x) => ({ ...x, docIc: docSvg('ic', x.name || 'Nurul Izzah', x.ic || '030214-10-5528'), docLicence: docSvg('licence', x.name || 'Nurul Izzah', x.licence || 'D030214551'), docBill: docSvg('bill', x.name || 'Nurul Izzah', 'Kolej Kediaman'), docStudent: x.student ? docSvg('student', x.name || 'Nurul Izzah', 'No. pelajar 2023998') : null }))
  const doc = (k, id, label, hint) => <FileDrop id={id} label={label} hint={hint} value={f[k]} onFile={(img, err) => (img ? up({ [k]: img }) : toast.error(err))} />

  if (done) return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent onClose={onClose} className="text-center sm:max-w-md">
        <CheckCircle2 className="mx-auto size-14 text-emerald-600" />
        <DialogTitle className="mt-3 text-2xl">Tempahan diterima</DialogTitle>
        <p className="mt-2 text-sm text-muted-foreground">Kami semak resit deposit dan dokumen, kemudian sahkan melalui WhatsApp{trip.loc === 'delivery' ? ' bersama caj hantar' : ''}.</p>
        <div className="mt-5 grid grid-cols-2 gap-y-2 rounded-lg bg-muted p-4 text-left text-sm">
          <span className="text-muted-foreground">No. tempahan</span><b>{done.id}</b>
          <span className="text-muted-foreground">Kereta</span><b>{c.name}</b>
          <span className="text-muted-foreground">Ambil</span><b>{fmtDT(R.pickupAt)}</b>
          <span className="text-muted-foreground">Pulang</span><b>{fmtDT(R.returnAt)}</b>
          <span className="text-muted-foreground">Deposit dibayar</span><b>{rm(BIZ.deposit)}</b>
          <span className="text-muted-foreground">Sewa (sebelum ambil kunci)</span><b>{rm(q.total)}{q.feeTbc && ' + caj hantar'}</b>
        </div>
        <Button variant="outline" className="mt-5" onClick={onClose}>Tutup</Button>
        <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">Ini demo. Tempahan disimpan dalam browser ni sahaja dan tidak dihantar kepada LZR. Tukar ke paparan Owner kat bar atas untuk tengok tempahan ni masuk.</p>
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

            <div className="mt-6 min-h-[320px]">
              {step === 0 && <TripFields trip={trip} setTrip={setTrip} full />}

              {step === 1 && <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field id="d-name" label="Nama penuh (seperti IC)"><Input id="d-name" value={f.name} onChange={(e) => up({ name: e.target.value })} autoComplete="name" /></Field>
                  <Field id="d-ic" label="No. IC"><Input id="d-ic" value={f.ic} onChange={(e) => up({ ic: e.target.value })} inputMode="numeric" placeholder="900101-10-1234" /></Field>
                  <Field id="d-ph" label="No. telefon (WhatsApp)"><Input id="d-ph" value={f.phone} onChange={(e) => up({ phone: e.target.value })} inputMode="tel" autoComplete="tel" placeholder="012-345 6789" /></Field>
                  <Field id="d-lic" label="No. lesen memandu"><Input id="d-lic" value={f.licence} onChange={(e) => up({ licence: e.target.value })} /></Field>
                  <Field id="d-addr" label="Alamat" className="sm:col-span-2"><Input id="d-addr" value={f.address} onChange={(e) => up({ address: e.target.value })} autoComplete="street-address" placeholder="Alamat rumah atau kolej kediaman" /></Field>
                  <Field id="d-lexp" label="Lesen tamat pada"><Input id="d-lexp" type="date" min={trip.rDate} value={f.licenceExp} onChange={(e) => up({ licenceExp: e.target.value })} /></Field>
                  <label className="flex items-center gap-2 self-end pb-2.5 text-sm"><input type="checkbox" className="size-4 accent-primary" checked={f.student} onChange={(e) => up({ student: e.target.checked })} />Saya pelajar</label>
                </div>
                <div className="rounded-lg border bg-muted/40 p-3">
                  <p className="mb-3 text-sm font-semibold">Orang yang boleh dihubungi masa kecemasan</p>
                  <div className="grid gap-3 sm:grid-cols-[1fr_140px_1fr]">
                    <Field id="d-emn" label="Nama"><Input id="d-emn" value={f.emName} onChange={(e) => up({ emName: e.target.value })} /></Field>
                    <Field id="d-emr" label="Hubungan"><NativeSelect id="d-emr" value={f.emRel} onChange={(e) => up({ emRel: e.target.value })}>{RELS.map((x) => <option key={x}>{x}</option>)}</NativeSelect></Field>
                    <Field id="d-emp" label="No. telefon"><Input id="d-emp" value={f.emPhone} onChange={(e) => up({ emPhone: e.target.value })} inputMode="tel" placeholder="013-456 7890" /></Field>
                  </div>
                </div>
                <Field id="d-notes" label="Nota (pilihan)"><Input id="d-notes" value={f.notes} onChange={(e) => up({ notes: e.target.value })} placeholder="Permintaan khas, masa sampai..." /></Field>
                <button type="button" className="text-xs font-semibold text-primary hover:underline" onClick={demoFill}>Demo: isi contoh maklumat</button>
              </div>}

              {step === 2 && <div className="space-y-3">
                <p className="text-sm text-muted-foreground">Ambil gambar terus dari telefon. Dokumen disemak sebelum tempahan disahkan.</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {doc('docIc', 'd-docic', 'Gambar IC', 'Depan, jelas')}
                  {doc('docLicence', 'd-doclic', 'Gambar lesen memandu', 'Masih sah')}
                  {doc('docBill', 'd-docbill', 'Bil air atau api', 'Untuk sahkan alamat')}
                  {f.student && doc('docStudent', 'd-docstu', 'Kad pelajar', 'Untuk pelajar')}
                </div>
                <button type="button" className="text-xs font-semibold text-primary hover:underline" onClick={demoDocs}>Demo: guna contoh dokumen</button>
              </div>}

              {step === 3 && q && <div className="space-y-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="grid size-36 shrink-0 place-items-center rounded-lg border-2 border-dashed bg-muted/50 p-3 text-center text-xs text-muted-foreground">QR DuitNow<br />LZR Kereta Sewa<br />diletak di sini</div>
                  <div className="text-sm"><p className="text-muted-foreground">Bayar deposit sekarang</p><p className="text-3xl font-extrabold text-navy">{rm(BIZ.deposit)}</p>
                    <p className="mt-1 text-muted-foreground">Sewa {rm(q.total)}{q.feeTbc && ' + caj hantar'} dibayar sebelum ambil kunci. Deposit dikembalikan dalam {BIZ.refundDays} hari bekerja lepas kereta dipulangkan.</p></div>
                </div>
                <FileDrop id="d-rcpt" label="Upload resit deposit" hint="Screenshot resit DuitNow atau bank" value={f.receipt} onFile={(img, err) => (img ? up({ receipt: img }) : toast.error(err))} onDemo={() => up({ receipt: receiptSvg('DEMO', rm(BIZ.deposit)) })} />
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">Deposit tidak dipulangkan jika tempahan dibatalkan.</p>
                <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-0.5 size-4 accent-primary" checked={f.agree} onChange={(e) => up({ agree: e.target.checked })} />
                  <span>Saya dah baca dan setuju dengan <a href="#syarat" onClick={onClose} className="font-semibold text-primary hover:underline">terma sewa LZR</a>, termasuk denda lewat, minyak, rokok dan tanggungjawab kemalangan serta saman.</span></label>
              </div>}
            </div>

            <div className="mt-6 flex items-center justify-between gap-2 border-t pt-4">
              {step > 0 ? <Button variant="ghost" onClick={() => setStep(step - 1)}><ArrowLeft />Kembali</Button> : <span />}
              <div className="flex items-center gap-3">
                {q && <span className="text-right text-sm md:hidden"><span className="block text-xs text-muted-foreground">Sewa</span><b>{rm(q.total)}</b></span>}
                {step < 3 ? <Button onClick={next}>Seterusnya<ArrowRight /></Button> : <Button onClick={submit}><Check />Hantar tempahan</Button>}
              </div>
            </div>
          </div>

          <aside className="hidden border-l bg-muted/40 p-6 md:block">
            <CarPic car={c} className="w-full" photoClass="aspect-[16/10] w-full" />
            <p className="mt-2 font-bold text-navy">{c.name} {c.year}</p>
            <p className="text-xs text-muted-foreground">{c.seats} tempat duduk · {c.bags} beg · {c.trans}</p>
            <Separator className="my-4" />
            {q ? <>
              <div className="space-y-1 text-xs text-muted-foreground">
                <p className="flex gap-2"><CalendarClock className="size-3.5 shrink-0" />{fmtDT(R.pickupAt)}<br />hingga {fmtDT(R.returnAt)}</p>
                <p className="flex gap-2"><MapPin className="size-3.5 shrink-0" />{trip.loc === 'delivery' ? 'Hantar ke lokasi anda' : 'Ambil di LZR Puncak Alam'}</p>
              </div>
              <Separator className="my-4" />
              <PriceLines q={q} className="text-xs" />
              <Separator className="my-4" />
              <div className="flex justify-between text-lg font-extrabold text-navy"><span>Sewa</span><span>{rm(q.total)}</span></div>
              <div className="mt-2 flex justify-between rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-accent-foreground"><span>Deposit sekarang</span><span>{rm(BIZ.deposit)}</span></div>
            </> : <p className="text-sm text-muted-foreground">{tErr}</p>}
          </aside>
        </div>
      </DialogContent>
    </Dialog>
  )
}
const Field = ({ id, label, children, className }) => <div className={cn('space-y-1.5', className)}><Label htmlFor={id} className="text-xs text-muted-foreground">{label}</Label>{children}</div>

function Terms() {
  const items = [
    [FileCheck2, 'Dokumen', 'IC, lesen memandu dan bil air atau api. Pelajar sertakan kad pelajar.'],
    [Wallet, `Deposit ${rm(BIZ.deposit)}`, `Dikembalikan dalam ${BIZ.refundDays} hari bekerja lepas kereta dipulangkan. Hangus jika tempahan dibatalkan.`],
    [Fuel, 'Minyak paras sama', `Pulangkan dengan minyak sama seperti masa ambil. Denda ${rm(BIZ.fuelFeePerBar)} setiap bar yang kurang.`],
    [Clock, 'Pulang tepat masa', `Lewat: ${rm(BIZ.lateFeePerHour)} sejam, maksimum ${BIZ.lateHourCap} jam. Lebih dari tu, caj separuh hari atau sehari.`],
    [Cigarette, 'Tiada rokok & arak', `Denda ${rm(BIZ.smokeFee)} jika ada bau atau habuk rokok, ${rm(BIZ.alcoholFee)} jika ada bau arak atau muntah.`],
    [Ban, "Tiada Touch 'n Go", 'Jika guna RFID kereta, ganti jumlah yang sama. Kemalangan dan saman tanggungjawab penyewa.'],
  ]
  return (
    <section id="syarat" className="scroll-mt-28 bg-navy text-white">
      <div className="mx-auto max-w-6xl px-5 py-20">
        <p className="text-sm font-bold uppercase tracking-[.14em] text-sun">Terma sewa</p>
        <h2 className="mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">Apa yang anda perlu tahu</h2>
        <div className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(([I, t, d]) => <div key={t} className="flex gap-4"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-white/10 text-sun"><I className="size-5" /></span><div><h3 className="font-bold">{t}</h3><p className="mt-1 text-sm text-white/70">{d}</p></div></div>)}
        </div>
        <details className="group mt-10 rounded-xl border border-white/15 bg-white/5 p-5">
          <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">Baca semua terma<span className="text-xl leading-none text-sun transition group-open:rotate-45">+</span></summary>
          <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-sm text-white/75">{TERMS.map((t) => <li key={t}>{t}</li>)}</ol>
        </details>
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
        {b.depositStatus === 'due' && <p className="mt-5 text-sm text-muted-foreground">Deposit {rm(b.ret.refund)} akan dipulangkan sebelum {fmtD(b.ret.refundBy, { day: 'numeric', month: 'long' })}.</p>}
      </CardContent></Card>}
      {demo && <p className="mt-4 text-center text-xs text-muted-foreground">Demo: cuba <button type="button" className="font-semibold text-primary hover:underline" onClick={() => { setId(demo.id); setPh('0' + demo.cust.phone.slice(2)) }}>{demo.id} dengan telefon 0{demo.cust.phone.slice(2)}</button></p>}
    </section>
  )
}

function Faq() {
  const q = FAQ
  return (
    <section id="faq" className="scroll-mt-28 border-t bg-secondary/40">
      <div className="mx-auto max-w-3xl px-5 py-20">
        <h2 className="text-center text-3xl font-extrabold tracking-tight text-navy">Soalan lazim sewa kereta Puncak Alam</h2>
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
        <div><Logo light /><p className="mt-3 max-w-sm text-sm text-white/60">Kereta sewa {BIZ.area}: {MODELS}. Unlimited KM, deposit {rm(BIZ.deposit)}.</p></div>
        <address className="space-y-1.5 text-sm not-italic text-white/70">
          <p className="flex items-center gap-2"><MapPin className="size-4" />{BIZ.address}</p>
          <p className="flex items-center gap-2"><Phone className="size-4" /><a className="hover:text-white" href={`tel:+${BIZ.wa}`}>{BIZ.phone}</a></p>
          <p className="flex items-center gap-2"><MessageCircle className="size-4" /><a className="hover:text-white" href={ask()} target="_blank" rel="noopener">WhatsApp kami</a></p>
        </address>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/50">© {new Date().getFullYear()} {BIZ.name}</div>
    </footer>
  )
}

export default function Customer() {
  const [trip, setTrip] = useState(defaultTrip)
  const [pick, setPick] = useState(null)
  const search = () => { const e = tripError(trip); if (e) return toast.error(e); document.getElementById('kereta')?.scrollIntoView({ behavior: 'smooth' }) }
  return (<>
    <Header /><Hero trip={trip} setTrip={setTrip} onSearch={search} /><Fleet trip={trip} onPick={setPick} /><WhyLZR /><HowItWorks /><Terms /><Lookup /><Faq /><Footer />
    {pick && <BookingFlow carId={pick} trip={trip} onTrip={setTrip} onClose={() => setPick(null)} />}
    <a href={ask()} target="_blank" rel="noopener" aria-label="WhatsApp LZR"
      className="fixed right-4 bottom-6 z-30 grid size-14 place-items-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-105"><MessageCircle className="size-7" /></a>
  </>)
}
