// Demo data store (localStorage). Production replaces this with a database (e.g. Supabase) behind the same functions.
import { useSyncExternalStore } from 'react'

export const BIZ = {
  name: 'LZR Car Rental',
  wa: '60123456789',
  hours: 'Setiap hari, 8 pagi hingga 10 malam',
  open: 8, close: 22,
  bufferHours: 2,          // cleaning and checking time between two rentals of the same car
  graceMins: 60,           // late return allowed before charges start
  lateFeePerHour: 2000,    // sen
  fuelFeePerBar: 1500,     // sen per 1/8 tank short
  minAge: 21,
  weekly: [7, 10],         // 7+ days: 10% off
  monthly: [30, 20],       // 30+ days: 20% off
}

export const LOCATIONS = [
  { id: 'office', name: 'Pejabat LZR', note: 'Ambil dan pulang di pejabat kami', fee: 0 },
  { id: 'delivery', name: 'Hantar ke alamat anda', note: 'Rumah, hotel atau pejabat dalam 15km', fee: 3000, address: true },
  { id: 'airport', name: 'Lapangan terbang', note: 'Jumpa di pintu ketibaan', fee: 5000 },
]

export const ADDONS = [
  { id: 'cdw', name: 'Perlindungan kemalangan (CDW)', desc: 'Caj kerosakan anda dihadkan kepada RM500', price: 2500, per: 'day' },
  { id: 'child', name: 'Kerusi bayi', desc: 'Untuk kanak-kanak 9 bulan hingga 4 tahun', price: 1000, per: 'day' },
  { id: 'driver', name: 'Pemandu tambahan', desc: 'Seorang lagi boleh bawa, perlu lesen sah', price: 2000, per: 'trip' },
]

export const PROMOS = { LZR10: { off: 10, label: 'Promo LZR10 (10%)' } }

export const CATS = ['Hatchback', 'Sedan', 'MPV', 'SUV', 'Van']

export const STATUS = { pending: 'Tunggu semakan', confirmed: 'Confirmed', ongoing: 'Sedang disewa', returned: 'Selesai', cancelled: 'Batal' }
export const FUEL = ['Kosong', '1/8', '1/4', '3/8', '1/2', '5/8', '3/4', '7/8', 'Penuh']

/* ---------- formatting & dates ---------- */
export const rm = (c) => 'RM' + (c / 100).toLocaleString('en-MY', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 })
const pad = (n) => String(n).padStart(2, '0')
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const dt = (d) => `${iso(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`
export const addDays = (n, from = new Date()) => { const d = new Date(from); d.setDate(d.getDate() + n); return iso(d) }
export const today = () => iso(new Date())
export const nowDT = () => dt(new Date())
export const fmtD = (s, o = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(s.slice(0, 10) + 'T00:00').toLocaleDateString('ms-MY', o)
export const fmtT = (s) => {
  const [h, m] = s.slice(11, 16).split(':').map(Number)
  const part = h < 12 ? 'pagi' : h < 14 ? 'tengah hari' : h < 19 ? 'petang' : 'malam'
  return `${h % 12 || 12}:${pad(m)} ${part}`
}
export const fmtDT = (s) => `${fmtD(s)}, ${fmtT(s)}`
export const hoursBetween = (a, b) => (new Date(b) - new Date(a)) / 36e5
// A rental day is 24 hours; the first hour past a full day is free.
export const daysOf = (a, b) => Math.max(1, Math.ceil((hoursBetween(a, b) - 1) / 24))
export const TIMES = Array.from({ length: (BIZ.close - BIZ.open) * 2 + 1 }, (_, i) => `${pad(BIZ.open + Math.floor(i / 2))}:${i % 2 ? '30' : '00'}`)

export const waLink = (phone, text) => `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
export const mapsLink = (addr) => `https://maps.google.com/?q=${encodeURIComponent(addr)}`
export const loc = (id) => LOCATIONS.find((l) => l.id === id)
export const addonOf = (id) => ADDONS.find((a) => a.id === id)

/* ---------- Malaysian IC helpers ---------- */
export const icDigits = (s) => (s || '').replace(/\D/g, '')
export const fmtIC = (s) => { const d = icDigits(s); return d.length === 12 ? `${d.slice(0, 6)}-${d.slice(6, 8)}-${d.slice(8)}` : s }
export function ageFromIC(ic, on = new Date()) {
  const d = icDigits(ic); if (d.length !== 12) return null
  const yy = +d.slice(0, 2), mm = +d.slice(2, 4), dd = +d.slice(4, 6)
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return null
  const y = yy + (yy > on.getFullYear() % 100 ? 1900 : 2000)
  let age = on.getFullYear() - y
  if (on.getMonth() + 1 < mm || (on.getMonth() + 1 === mm && on.getDate() < dd)) age--
  return age
}

/* ---------- pricing ---------- */
export function quote({ carId, pickupAt, returnAt, pickupLoc = 'office', returnLoc = 'office', addons = [], promo = '' }) {
  const c = carOf(carId); const days = daysOf(pickupAt, returnAt)
  const rental = c.daily * days
  const longPct = days >= BIZ.monthly[0] ? BIZ.monthly[1] : days >= BIZ.weekly[0] ? BIZ.weekly[1] : 0
  const longOff = Math.round((rental * longPct) / 100)
  const code = promo.trim().toUpperCase(); const p = PROMOS[code]
  const promoOff = p ? Math.round(((rental - longOff) * p.off) / 100) : 0
  const extras = addons.map((id) => { const a = addonOf(id); return { id, name: a.name, amount: a.per === 'day' ? a.price * days : a.price } })
  const fees = []
  if (loc(pickupLoc).fee) fees.push({ name: `Hantar kereta (${loc(pickupLoc).name.toLowerCase()})`, amount: loc(pickupLoc).fee })
  if (loc(returnLoc).fee) fees.push({ name: `Ambil semula kereta (${loc(returnLoc).name.toLowerCase()})`, amount: loc(returnLoc).fee })
  const sum = (l) => l.reduce((a, x) => a + x.amount, 0)
  const total = rental - longOff - promoOff + sum(extras) + sum(fees)
  return { days, daily: c.daily, rental, longPct, longOff, promo: p ? code : null, promoLabel: p?.label, promoOff, extras, fees, total, deposit: c.deposit }
}

/* ---------- demo images ---------- */
const svgUrl = (s) => 'data:image/svg+xml,' + encodeURIComponent(s)
export function docSvg(kind, name, no) {
  const lic = kind === 'licence'
  return svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='340' height='214'><rect width='340' height='214' rx='14' fill='${lic ? '#fdf4d8' : '#dbeafe'}'/><rect width='340' height='42' rx='14' fill='${lic ? '#b45309' : '#1e3a8a'}'/><rect y='28' width='340' height='14' fill='${lic ? '#b45309' : '#1e3a8a'}'/><text x='16' y='28' font-family='Arial' font-size='15' font-weight='bold' fill='#fff'>${lic ? 'LESEN MEMANDU' : 'KAD PENGENALAN'}</text><rect x='16' y='58' width='78' height='96' rx='6' fill='#cbd5e1'/><circle cx='55' cy='92' r='18' fill='#94a3b8'/><rect x='30' y='116' width='50' height='30' rx='14' fill='#94a3b8'/><text x='108' y='78' font-family='Arial' font-size='13' font-weight='bold' fill='#111'>${name.toUpperCase().slice(0, 26)}</text><text x='108' y='102' font-family='Arial' font-size='13' fill='#333'>${no}</text><text x='108' y='126' font-family='Arial' font-size='12' fill='#555'>${lic ? 'Kelas D · CDL' : 'WARGANEGARA'}</text><text x='170' y='196' font-family='Arial' font-size='12' fill='#999' text-anchor='middle'>Contoh dokumen (demo)</text></svg>`)
}
export function receiptSvg(ref, amount) {
  return svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='300' height='420'><rect width='300' height='420' fill='#fff'/><rect width='300' height='64' fill='#ed1c24'/><text x='150' y='40' font-family='Arial' font-size='19' font-weight='bold' fill='#fff' text-anchor='middle'>DuitNow Transfer</text><circle cx='150' cy='120' r='24' fill='#e6f6ec'/><path d='M139 120l8 8 15-16' stroke='#16a34a' stroke-width='4' fill='none'/><text x='150' y='175' font-family='Arial' font-size='14' fill='#555' text-anchor='middle'>Transfer Successful</text><text x='150' y='225' font-family='Arial' font-size='34' font-weight='bold' text-anchor='middle'>${amount}</text><text x='150' y='275' font-family='Arial' font-size='13' fill='#555' text-anchor='middle'>Ref: ${ref}</text><text x='150' y='300' font-family='Arial' font-size='13' fill='#555' text-anchor='middle'>To: LZR CAR RENTAL</text><text x='150' y='395' font-family='Arial' font-size='11' fill='#aaa' text-anchor='middle'>Contoh resit (demo)</text></svg>`)
}

/* ---------- seed data ---------- */
const KEY = 'lzr-v1'
function seed() {
  let r = 7; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647)
  const pick = (a) => a[Math.floor(rnd() * a.length)]
  const at = (day, hhmm, from = new Date()) => `${addDays(day, from)}T${hhmm}`
  const car = (id, plate, name, year, cat, body, color, seats, bags, daily, deposit, km, extra = {}) =>
    ({ id, plate, name, year, cat, body, color, seats, bags, trans: 'Auto', fuel: 'Petrol', daily, deposit, mileage: km, status: 'active', note: '',
      roadtax: addDays(90 + Math.floor(rnd() * 200)), insurance: addDays(90 + Math.floor(rnd() * 200)), ...extra })
  const cars = [
    car('c1', 'VKB 2381', 'Perodua Axia', 2023, 'Hatchback', 'hatch', '#cbd5e1', 5, 1, 9000, 10000, 21000),
    car('c2', 'VLA 7720', 'Perodua Myvi', 2024, 'Hatchback', 'hatch', '#dc2626', 5, 2, 12000, 15000, 14000),
    car('c3', 'WC 5524 K', 'Perodua Myvi', 2022, 'Hatchback', 'hatch', '#f8fafc', 5, 2, 11000, 15000, 41000),
    car('c4', 'VJT 1093', 'Perodua Bezza', 2023, 'Sedan', 'sedan', '#64748b', 5, 3, 11000, 15000, 26000, { roadtax: addDays(12) }),
    car('c5', 'VMB 4416', 'Proton Saga', 2024, 'Sedan', 'sedan', '#1d4ed8', 5, 3, 11000, 15000, 9000),
    car('c6', 'VKP 8801', 'Honda City', 2023, 'Sedan', 'sedan', '#f8fafc', 5, 3, 17000, 20000, 30000),
    car('c7', 'WD 3307 F', 'Toyota Vios', 2022, 'Sedan', 'sedan', '#1f2937', 5, 3, 16000, 20000, 45000, { insurance: addDays(20) }),
    car('c8', 'VLM 6620', 'Perodua Alza', 2024, 'MPV', 'mpv', '#cbd5e1', 7, 3, 19000, 30000, 12000),
    car('c9', 'VKR 1150', 'Proton X50', 2023, 'SUV', 'suv', '#7f1d1d', 5, 3, 24000, 30000, 22000),
    car('c10', 'WB 9078 H', 'Toyota Innova', 2022, 'MPV', 'mpv', '#1f2937', 8, 4, 28000, 30000, 52000),
    car('c11', 'VHD 4432', 'Hyundai Starex', 2021, 'Van', 'van', '#f8fafc', 11, 5, 40000, 50000, 88000, { status: 'maintenance', note: 'Tukar tayar dan servis brek' }),
  ]
  const PEOPLE = [
    ['Ahmad Faizal bin Rahman', '60123341201', '900412105531', 'faizal.r@gmail.com'],
    ['Nur Aisyah binti Kamal', '60167782230', '950823085522', 'aisyahkamal@gmail.com'],
    ['Lim Wei Jie', '60192219087', '880115145673', 'weijie.lim@yahoo.com'],
    ['Siti Hajar binti Osman', '60137765410', '970301106688', 'sitihajar.o@gmail.com'],
    ['Muhammad Hakim bin Yusof', '60174410925', '020527100937', 'hakimyusof@gmail.com'],
    ['Priya a/p Raman', '60125509981', '910907075544', 'priya.raman@gmail.com'],
    ['Amirul Hafiz bin Zainal', '60189903312', '930618016655', 'amirulhz@gmail.com'],
    ['Tan Mei Ling', '60162238874', '860222105782', 'meiling.tan@gmail.com'],
    ['Rosli bin Mat Saad', '60113328871', '850709035511', 'roslims@gmail.com'],
    ['Farah Nadia binti Ismail', '60148812765', '990130146620', 'farahnadia@gmail.com'],
  ]
  const custOf = ([name, phone, ic, email], i) => ({ name, phone, ic, email, licence: ic.slice(0, 6) + String(400 + i), licenceExp: addDays(300 + i * 40) })
  const bookings = []; let n = 2400
  const mk = (carId, pickupAt, returnAt, who, status, o = {}) => {
    n++; const id = 'LZR' + n; const c = cars.find((x) => x.id === carId)
    const req = { carId, pickupAt, returnAt, pickupLoc: o.pickupLoc || 'office', returnLoc: o.returnLoc || o.pickupLoc || 'office', addons: o.addons || [], promo: o.promo || '' }
    const q = quoteWith(cars, req); const cust = custOf(PEOPLE[who], who)
    const b = { id, created: o.created || dt(new Date(new Date(pickupAt) - (2 + Math.floor(rnd() * 6)) * 864e5)), ...req, address: o.address || '', q, cust,
      docs: { ic: docSvg('ic', cust.name, fmtIC(cust.ic)), licence: docSvg('licence', cust.name, cust.licence) }, receipt: receiptSvg(id, rm(q.total)),
      status, verified: status !== 'pending', handover: null, ret: null, depositStatus: 'none', notes: o.notes || '' }
    bookings.push(b); return b
  }
  const hand = (b, km, fuel = 8) => { b.handover = { at: b.pickupAt, mileage: km, fuel, checks: { ic: true, licence: true, deposit: true, photos: true }, notes: '', by: pick(['Azlan', 'Shah']) }; b.depositStatus = 'held' }
  const back = (b, km, fuel = 8, charges = []) => { b.ret = { at: b.returnAt, mileage: km, fuel, damage: '', notes: '', charges, refund: b.q.deposit }; b.depositStatus = 'refunded' }

  // History: each car rented on and off over the past 5 months, all returned.
  const start = new Date(); start.setDate(start.getDate() - 185)
  for (const c of cars) {
    let day = Math.floor(rnd() * 6); let odo = c.mileage
    while (day < 177) {
      const len = 1 + Math.floor(rnd() * (c.cat === 'Van' ? 3 : 5)); const h = pick(['09:00', '10:00', '12:00', '15:00'])
      const who = Math.floor(rnd() * PEOPLE.length)
      if (rnd() < 0.08) { mk(c.id, at(day, h, start), at(day + len, h, start), who, 'cancelled') } else {
        const b = mk(c.id, at(day, h, start), at(day + len, h, start), who, 'returned', { addons: rnd() < 0.3 ? ['cdw'] : [], pickupLoc: rnd() < 0.2 ? 'delivery' : 'office', address: 'Alamat pelanggan' })
        const km = len * (80 + Math.floor(rnd() * 170)); hand(b, odo); odo += km
        back(b, odo, 8, who === 8 && day > 90 ? [{ label: 'Pulang lewat 26 jam', amount: 26 * BIZ.lateFeePerHour }] : [])
      }
      day += len + 2 + Math.floor(rnd() * (c.daily > 20000 ? 12 : 7))
    }
    c.mileage = odo
  }
  const cs = (id) => cars.find((c) => c.id === id)
  cs('c3').serviceAt = Math.ceil((cs('c3').mileage + 300) / 100) * 100
  for (const c of cars) c.serviceAt ??= Math.ceil((c.mileage + 1500) / 10000) * 10000

  // Now: cars out, pickups and returns today, upcoming bookings.
  const now = new Date(); const late = new Date(now - 2 * 36e5); late.setMinutes(late.getMinutes() < 30 ? 0 : 30, 0, 0)
  const lateReturn = dt(late); const latePick = dt(new Date(late - 3 * 864e5))
  hand(mk('c2', latePick, lateReturn, 2, 'ongoing', { addons: ['cdw'] }), cs('c2').mileage, 8)
  hand(mk('c6', at(-1, '09:00'), at(2, '18:00'), 0, 'ongoing', { pickupLoc: 'airport', returnLoc: 'office' }), cs('c6').mileage, 8)
  hand(mk('c9', at(-2, '10:00'), at(0, '20:00'), 5, 'ongoing', { addons: ['child'] }), cs('c9').mileage, 8)
  mk('c4', at(0, '15:00'), at(2, '15:00'), 3, 'confirmed', { notes: 'Nak ambil sendiri, datang dengan suami' })
  mk('c3', at(1, '08:00'), at(3, '08:00'), 6, 'confirmed', { pickupLoc: 'delivery', address: 'No 18, Jalan Setia Indah U13/22, Setia Alam' })
  mk('c1', at(1, '10:00'), at(2, '10:00'), 8, 'pending', { created: at(0, '07:40') })
  mk('c8', at(2, '09:00'), at(5, '09:00'), 1, 'pending', { pickupLoc: 'delivery', address: 'Residensi Alam Damai Blok C, 12-3', addons: ['child', 'cdw'], created: at(0, '08:15') })
  mk('c10', at(3, '11:00'), at(6, '11:00'), 9, 'confirmed', { pickupLoc: 'airport', addons: ['driver'], notes: 'Penerbangan AK 6125, sampai 10:40 pagi' })
  mk('c5', at(5, '10:00'), at(12, '10:00'), 7, 'confirmed', { addons: ['cdw'] })
  mk('c7', at(8, '14:00'), at(10, '14:00'), 4, 'pending', { promo: 'LZR10', created: at(-1, '21:05') })
  mk('c1', at(4, '09:00'), at(5, '09:00'), 3, 'cancelled')

  return { cars, bookings, seq: n, blacklist: { '850709035511': 'Pulang lewat 26 jam, caj lewat tak dibayar' } }
}

/* ---------- store ---------- */
let state = null
function load() { try { return JSON.parse(localStorage.getItem(KEY)) || seed() } catch { return seed() } }
const subs = new Set()
function set(next) {
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { return false }
  state = next; subs.forEach((f) => f()); return true
}
export const useDB = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => state)
export const carOf = (id) => state?.cars.find((c) => c.id === id)
function quoteWith(cars, req) { const prev = state; state = { cars }; try { return quote(req) } finally { state = prev } }

// When a booking holds its car: from pickup until return plus cleaning time. A car still out after its return time stays blocked.
const span = (b) => {
  const end = b.status === 'ongoing' ? Math.max(+new Date(b.returnAt), Date.now()) : +new Date(b.returnAt)
  return [+new Date(b.pickupAt), end + BIZ.bufferHours * 36e5]
}
const holds = (b) => ['pending', 'confirmed', 'ongoing'].includes(b.status)

export const db = {
  get: () => state,
  reset() { localStorage.removeItem(KEY); set(seed()) },
  conflicts(carId, pickupAt, returnAt, ignoreId) {
    const s = +new Date(pickupAt), e = +new Date(returnAt) + BIZ.bufferHours * 36e5
    return state.bookings.filter((b) => b.carId === carId && b.id !== ignoreId && holds(b) && (() => { const [bs, be] = span(b); return s < be && bs < e })())
  },
  isFree: (carId, pickupAt, returnAt) => carOf(carId)?.status === 'active' && !db.conflicts(carId, pickupAt, returnAt).length,
  add(b) {
    const id = 'LZR' + (state.seq + 1)
    return set({ ...state, seq: state.seq + 1, bookings: [...state.bookings, { ...b, id, created: nowDT(), status: 'pending', verified: false, handover: null, ret: null, depositStatus: 'none' }] }) ? id : null
  },
  update(id, patch) { return set({ ...state, bookings: state.bookings.map((b) => (b.id === id ? { ...b, ...patch } : b)) }) },
  updateCar(id, patch) { return set({ ...state, cars: state.cars.map((c) => (c.id === id ? { ...c, ...patch } : c)) }) },
  addCar(c) { const id = 'c' + (Math.max(...state.cars.map((x) => +x.id.slice(1))) + 1); return set({ ...state, cars: [...state.cars, { ...c, id }] }) ? id : null },
  setBlacklist(ic, reason) { const bl = { ...state.blacklist }; if (reason) bl[icDigits(ic)] = reason; else delete bl[icDigits(ic)]; return set({ ...state, blacklist: bl }) },
  blacklisted: (ic) => state.blacklist[icDigits(ic)],
  find: (id, phone) => state.bookings.find((b) => b.id === id.trim().toUpperCase() && b.cust.phone.slice(-7) === phone.replace(/\D/g, '').slice(-7)),
}

/* ---------- derived numbers ---------- */
export const extraCharges = (b) => (b.ret?.charges || []).reduce((a, x) => a + x.amount, 0)
export const earned = (b) => (['confirmed', 'ongoing', 'returned'].includes(b.status) ? b.q.total + extraCharges(b) : 0)
export const isOverdue = (b) => b.status === 'ongoing' && Date.now() > +new Date(b.returnAt) + BIZ.graceMins * 6e4
export function lateCharge(b, returnedAt) {
  const mins = (new Date(returnedAt) - new Date(b.returnAt)) / 6e4
  if (mins <= BIZ.graceMins) return null
  const hours = Math.ceil(mins / 60); return { hours, amount: hours * BIZ.lateFeePerHour }
}
// Share of car-hours rented between two times, over active cars.
export function utilisation(cars, bookings, from, to) {
  const active = cars.filter((c) => c.status === 'active'); if (!active.length || to <= from) return 0
  let used = 0
  for (const b of bookings) {
    if (!['ongoing', 'returned', 'confirmed'].includes(b.status) || !active.some((c) => c.id === b.carId)) continue
    const s = Math.max(+new Date(b.pickupAt), from), e = Math.min(+new Date(b.ret?.at || b.returnAt), to)
    if (e > s) used += e - s
  }
  return used / (active.length * (to - from))
}
export const carAlerts = (c) => {
  const out = []; const t = today(); const soon = addDays(30)
  if (c.status === 'maintenance') out.push(['danger', `Dalam servis${c.note ? ': ' + c.note : ''}`])
  if (c.roadtax <= soon) out.push([c.roadtax < t ? 'danger' : 'warn', `Roadtax tamat ${fmtD(c.roadtax, { day: 'numeric', month: 'short', year: 'numeric' })}`])
  if (c.insurance <= soon) out.push([c.insurance < t ? 'danger' : 'warn', `Insurans tamat ${fmtD(c.insurance, { day: 'numeric', month: 'short', year: 'numeric' })}`])
  if (c.serviceAt - c.mileage <= 1000) out.push(['warn', `Servis pada ${c.serviceAt.toLocaleString('en-MY')} km (tinggal ${(c.serviceAt - c.mileage).toLocaleString('en-MY')} km)`])
  return out
}

/* ---------- WhatsApp messages ---------- */
export function messages(b) {
  const c = carOf(b.carId); const first = b.cust.name.split(' ')[0]
  const where = (id) => (id === 'delivery' ? b.address || 'alamat anda' : loc(id).name)
  return {
    confirm: `Salam ${first}, tempahan ${b.id} disahkan ✅\n\n🚗 ${c.name} (${c.plate})\n📅 Ambil: ${fmtDT(b.pickupAt)} di ${where(b.pickupLoc)}\n📅 Pulang: ${fmtDT(b.returnAt)} di ${where(b.returnLoc)}\n\nSila bawa IC dan lesen asal. Deposit keselamatan ${rm(b.q.deposit)} dibayar masa ambil kereta dan dipulangkan selepas kereta dipulangkan.\n\nTerima kasih pilih ${BIZ.name}.`,
    remind: `Salam ${first}, peringatan: kereta ${c.name} anda sedia untuk diambil ${fmtDT(b.pickupAt)} di ${where(b.pickupLoc)}. Jangan lupa IC, lesen dan deposit ${rm(b.q.deposit)}.`,
    returnRemind: `Salam ${first}, peringatan mesra: ${c.name} (${c.plate}) perlu dipulangkan ${fmtDT(b.returnAt)} di ${where(b.returnLoc)}. Sila isi minyak ke paras asal. Nak sambung sewa? Balas mesej ni.`,
    late: `Salam ${first}, ${c.name} (${c.plate}) sepatutnya dipulangkan ${fmtDT(b.returnAt)}. Boleh maklumkan bila anda sampai? Caj lewat ${rm(BIZ.lateFeePerHour)} sejam dikenakan selepas ${BIZ.graceMins} minit.`,
    thanks: `Terima kasih ${first} sebab sewa dengan ${BIZ.name} 🙏 Deposit ${rm(b.ret?.refund ?? b.q.deposit)} dah dipulangkan. Kalau sudi, tinggalkan review untuk kami. Jumpa lagi!`,
  }
}

// Load last, once every helper above exists (the seed uses them).
state = load()
