// Demo data store (localStorage). Production replaces this with a database (e.g. Supabase) behind the same functions.
import { useSyncExternalStore } from 'react'

// Business rules come from LZR's own rental form. Cars, rates and staff names are sample values.
export const BIZ = {
  name: 'LZR Kereta Sewa Puncak Alam',
  short: 'LZR Kereta Sewa',
  area: 'Puncak Alam',
  wa: '601112230107',
  phone: '01112230107',
  open: 8, close: 22,       // times offered in the booking form (sample)
  bufferHours: 2,           // cleaning and checking time between two rentals of the same car
  graceMins: 0,
  lateFeePerHour: 2000,     // RM20 per hour late
  lateHourCap: 6,           // over 6 hours late: half-day charge; over half a day: a full day, and so on
  fuelFeePerBar: 2000,      // RM20 per fuel bar short
  smokeFee: 5000,           // smoke smell or ash
  alcoholFee: 5000,         // alcohol smell or vomit
  deposit: 10000,           // RM100, paid when booking
  refundDays: 5,            // deposit back within 5 working days of return
  // From LZR's poster: "Lebih hari, lebih murah". Percentages are sample values for the demo.
  longStay: [[7, 15], [3, 10]], // [minimum full days, % off the rental]
  address: 'Bandar Puncak Alam, 42300 Selangor',
  url: 'https://hakimcorleone.github.io/lzr-car-rental/',
}

export const LOCATIONS = [
  { id: 'office', name: 'Ambil sendiri di LZR Puncak Alam', short: 'LZR Puncak Alam' },
  { id: 'delivery', name: 'Hantar ke lokasi anda', short: 'Hantar ke lokasi', note: 'Caj ikut kawasan', address: true },
]

export const CATS = ['Hatchback', 'Sedan', 'MPV', 'SUV', 'Van']
export const STATUS = { pending: 'Tunggu semakan', confirmed: 'Confirmed', ongoing: 'Sedang disewa', returned: 'Selesai', cancelled: 'Batal' }
export const DEPOSIT = { held: 'dipegang', due: 'perlu dipulangkan', refunded: 'dipulangkan', forfeit: 'hangus (batal)', used: 'ditolak untuk caj' }
export const FUEL = ['Kosong', '1 bar', '2 bar', '3 bar', '4 bar', '5 bar', '6 bar', '7 bar', 'Penuh']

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
export const TIMES = Array.from({ length: (BIZ.close - BIZ.open) * 2 + 1 }, (_, i) => `${pad(BIZ.open + Math.floor(i / 2))}:${i % 2 ? '30' : '00'}`)
export const addWorkingDays = (s, n) => { const d = new Date(s.slice(0, 10) + 'T00:00'); while (n > 0) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) n-- } return iso(d) }

export const waLink = (phone, text) => `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
export const mapsLink = (addr) => `https://maps.google.com/?q=${encodeURIComponent(addr)}`
export const loc = (id) => LOCATIONS.find((l) => l.id === id)
export const where = (b, id) => (id === 'delivery' ? b.address || 'Lokasi pelanggan' : loc(id).short)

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
export const normPhone = (s) => { const d = (s || '').replace(/\D/g, ''); return d.startsWith('0') ? '6' + d : d }
export const validPhone = (s) => /^(60|0)1\d{8,9}$/.test((s || '').replace(/\D/g, ''))

/* ---------- pricing ---------- */
// Full days, then a half-day rate for up to 12 extra hours, or a full day beyond that. Shortest rental: half a day.
export function quote({ carId, pickupAt, returnAt, pickupLoc = 'office', returnLoc = 'office', deliveryFee = null }) {
  const c = carOf(carId); const h = Math.max(0, hoursBetween(pickupAt, returnAt))
  let full = Math.floor(h / 24); let rem = h - full * 24; let half = 0
  if (rem > 0.01) { if (rem <= 12) half = 1; else full++ }
  if (!full && !half) half = 1
  const gross = full * c.daily + half * c.half
  const tier = BIZ.longStay.find(([d]) => full >= d)
  const discount = tier ? Math.round((gross * tier[1]) / 100 / 100) * 100 : 0
  const rental = gross - discount
  const needsDelivery = pickupLoc === 'delivery' || returnLoc === 'delivery'
  const fees = needsDelivery ? [{ name: 'Caj hantar / ambil kereta', amount: deliveryFee ?? 0, tbc: deliveryFee == null }] : []
  const total = rental + fees.reduce((a, x) => a + x.amount, 0)
  return { full, half, days: full + half / 2, daily: c.daily, halfRate: c.half, gross, discount, discountPct: tier ? tier[1] : 0, discountDays: tier ? tier[0] : 0, rental, fees, feeTbc: fees.some((x) => x.tbc), total, deposit: BIZ.deposit }
}
export const fmtDays = (q) => [q.full && `${q.full} hari`, q.half && 'separuh hari'].filter(Boolean).join(' + ')

// LZR rule: RM20/hour up to 6 hours; 6-12 hours: half-day rate; over 12 hours: a full day. Repeats for each further day.
export function lateCharge(b, returnedAt) {
  const mins = (new Date(returnedAt) - new Date(b.returnAt)) / 6e4 - BIZ.graceMins
  if (mins <= 0) return null
  const hours = Math.ceil(mins / 60); const days = Math.floor(hours / 24); const rem = hours % 24
  const remFee = !rem ? 0 : rem <= BIZ.lateHourCap ? rem * BIZ.lateFeePerHour : rem <= 12 ? b.q.halfRate : b.q.daily
  const rule = !rem ? '' : rem <= BIZ.lateHourCap ? `${rem} jam × ${rm(BIZ.lateFeePerHour)}` : rem <= 12 ? 'caj separuh hari' : 'caj 1 hari'
  return { hours, amount: days * b.q.daily + remFee, rule: [days && `${days} hari`, rule].filter(Boolean).join(' + ') }
}

/* ---------- demo images ---------- */
const svgUrl = (s) => 'data:image/svg+xml,' + encodeURIComponent(s)
export function docSvg(kind, name, no) {
  const K = { ic: ['KAD PENGENALAN', '#dbeafe', '#1e3a8a', 'WARGANEGARA'], licence: ['LESEN MEMANDU', '#fdf4d8', '#b45309', 'Kelas D · CDL'], bill: ['BIL UTILITI', '#f1f5f9', '#334155', 'Alamat semasa'], student: ['KAD PELAJAR', '#ecfdf5', '#047857', 'Pelajar sepenuh masa'] }[kind]
  return svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='340' height='214'><rect width='340' height='214' rx='14' fill='${K[1]}'/><rect width='340' height='42' rx='14' fill='${K[2]}'/><rect y='28' width='340' height='14' fill='${K[2]}'/><text x='16' y='28' font-family='Arial' font-size='15' font-weight='bold' fill='#fff'>${K[0]}</text><rect x='16' y='58' width='78' height='96' rx='6' fill='#cbd5e1'/><circle cx='55' cy='92' r='18' fill='#94a3b8'/><rect x='30' y='116' width='50' height='30' rx='14' fill='#94a3b8'/><text x='108' y='78' font-family='Arial' font-size='13' font-weight='bold' fill='#111'>${name.toUpperCase().slice(0, 26)}</text><text x='108' y='102' font-family='Arial' font-size='13' fill='#333'>${no}</text><text x='108' y='126' font-family='Arial' font-size='12' fill='#555'>${K[3]}</text><text x='170' y='196' font-family='Arial' font-size='12' fill='#999' text-anchor='middle'>Contoh dokumen (demo)</text></svg>`)
}
export function receiptSvg(ref, amount) {
  return svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='300' height='420'><rect width='300' height='420' fill='#fff'/><rect width='300' height='64' fill='#ed1c24'/><text x='150' y='40' font-family='Arial' font-size='19' font-weight='bold' fill='#fff' text-anchor='middle'>DuitNow Transfer</text><circle cx='150' cy='120' r='24' fill='#e6f6ec'/><path d='M139 120l8 8 15-16' stroke='#16a34a' stroke-width='4' fill='none'/><text x='150' y='175' font-family='Arial' font-size='14' fill='#555' text-anchor='middle'>Transfer Successful</text><text x='150' y='225' font-family='Arial' font-size='34' font-weight='bold' text-anchor='middle'>${amount}</text><text x='150' y='275' font-family='Arial' font-size='13' fill='#555' text-anchor='middle'>Ref: ${ref}</text><text x='150' y='300' font-family='Arial' font-size='13' fill='#555' text-anchor='middle'>To: LZR KERETA SEWA</text><text x='150' y='395' font-family='Arial' font-size='11' fill='#aaa' text-anchor='middle'>Contoh resit (demo)</text></svg>`)
}

/* ---------- seed data ---------- */
const KEY = 'lzr-v5'
function seed() {
  let r = 7; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647)
  const pick = (a) => a[Math.floor(rnd() * a.length)]
  const at = (day, hhmm, from = new Date()) => `${addDays(day, from)}T${hhmm}`
  const car = (id, plate, name, year, cat, body, color, seats, bags, daily, half, km, extra = {}) =>
    ({ id, plate, name, year, cat, body, color, seats, bags, trans: 'Auto', fuel: 'Petrol', daily, half, mileage: km, status: 'active', note: '',
      roadtax: addDays(90 + Math.floor(rnd() * 200)), insurance: addDays(90 + Math.floor(rnd() * 200)), ...extra })
  // Perodua line-up as on LZR's poster (Axia, Bezza, Myvi, Alza). Plates, years and rates are sample values.
  const cars = [
    car('c1', 'VKB 2381', 'Perodua Axia', 2023, 'Hatchback', 'hatch', '#cbd5e1', 5, 1, 8000, 5000, 21000),
    car('c2', 'VLA 7720', 'Perodua Myvi', 2024, 'Hatchback', 'hatch', '#475569', 5, 2, 11000, 7000, 14000),
    car('c3', 'WC 5524 K', 'Perodua Myvi', 2022, 'Hatchback', 'hatch', '#cbd5e1', 5, 2, 10000, 6000, 41000),
    car('c4', 'VJT 1093', 'Perodua Bezza', 2023, 'Sedan', 'sedan', '#475569', 5, 3, 10000, 6000, 26000, { roadtax: addDays(12) }),
    car('c5', 'VMB 4416', 'Perodua Axia', 2024, 'Hatchback', 'hatch', '#475569', 5, 1, 9000, 5500, 9000),
    car('c6', 'VKP 8801', 'Perodua Bezza', 2024, 'Sedan', 'sedan', '#cbd5e1', 5, 3, 11000, 6500, 30000),
    car('c7', 'WD 3307 F', 'Perodua Axia', 2022, 'Hatchback', 'hatch', '#f8fafc', 5, 1, 8000, 5000, 45000, { insurance: addDays(20) }),
    car('c8', 'VLM 6620', 'Perodua Alza', 2024, 'MPV', 'mpv', '#cbd5e1', 7, 3, 16000, 10000, 12000),
    car('c9', 'VKR 1150', 'Perodua Myvi', 2023, 'Hatchback', 'hatch', '#1f2937', 5, 2, 11000, 6500, 22000),
    car('c10', 'WB 9078 H', 'Perodua Alza', 2023, 'MPV', 'mpv', '#475569', 7, 3, 15000, 9500, 52000),
    car('c11', 'VHD 4432', 'Perodua Bezza', 2021, 'Sedan', 'sedan', '#f8fafc', 5, 3, 9000, 5500, 88000, { status: 'maintenance', note: 'Tukar tayar dan servis brek' }),
  ]
  const PEOPLE = [
    ['Ahmad Faizal bin Rahman', '60123341201', '900412105531', 'No 14, Jalan Laman 2, Bandar Puncak Alam', ['Rahman bin Ali', 'Bapa', '60193320011'], false],
    ['Nur Aisyah binti Kamal', '60167782230', '030823085522', 'Kolej Kediaman Pelajar, Puncak Alam', ['Kamal bin Musa', 'Bapa', '60125567812'], true],
    ['Lim Wei Jie', '60192219087', '880115145673', 'Sentrovue Blok B, 7-3, Puncak Alam', ['Tan Siew Mei', 'Isteri', '60162210098'], false],
    ['Siti Hajar binti Osman', '60137765410', '970301106688', 'No 3, Jalan Simfoni 4, Alam Perdana', ['Osman bin Hassan', 'Bapa', '60137765401'], false],
    ['Muhammad Hakim bin Yusof', '60174410925', '040527100937', 'Kolej Kediaman Pelajar, Puncak Alam', ['Yusof bin Daud', 'Bapa', '60174410900'], true],
    ['Priya a/p Raman', '60125509981', '910907075544', 'Melodi Perdana Blok C, 12-5', ['Raman a/l Muthu', 'Suami', '60125509900'], false],
    ['Amirul Hafiz bin Zainal', '60189903312', '021118016655', 'No 22, Jalan Cherry 3, Hillpark', ['Zainal bin Ahmad', 'Bapa', '60189903300'], true],
    ['Tan Mei Ling', '60162238874', '860222105782', 'No 11, Jalan Grandeur 7, Eco Grandeur', ['Lee Kok Wai', 'Suami', '60162238800'], false],
    ['Rosli bin Mat Saad', '60113328871', '850709035511', 'Kenari Court, 2-2, Puncak Alam', ['Aminah binti Ali', 'Isteri', '60113328800'], false],
    ['Farah Nadia binti Ismail', '60148812765', '010130146620', 'Kolej Kediaman Pelajar, Puncak Alam', ['Ismail bin Kassim', 'Bapa', '60148812700'], true],
  ]
  const DEST = ['Balik kampung, Ipoh', 'Shah Alam', 'Kuala Lumpur', 'Kuantan', 'Melaka', 'KLIA', 'Kuala Selangor', 'Johor Bahru', 'Cameron Highlands']
  const custOf = ([name, phone, ic, address, em, student], i) => ({ name, phone, ic, address, emName: em[0], emRel: em[1], emPhone: em[2], student, licence: ic.slice(0, 6) + String(400 + i), licenceExp: addDays(300 + i * 40) })
  const bookings = []; let n = 2400
  const mk = (carId, pickupAt, returnAt, who, status, o = {}) => {
    n++; const id = 'LZR' + n
    const req = { carId, pickupAt, returnAt, pickupLoc: o.pickupLoc || 'office', returnLoc: o.returnLoc || o.pickupLoc || 'office', deliveryFee: o.deliveryFee ?? ((o.pickupLoc || o.returnLoc) === 'delivery' && status !== 'pending' ? 2000 : null) }
    const q = quoteWith(cars, req); const cust = custOf(PEOPLE[who], who)
    const b = { id, created: o.created || dt(new Date(new Date(pickupAt) - (2 + Math.floor(rnd() * 6)) * 864e5)), ...req, address: o.address || '', destination: o.destination || pick(DEST), q, cust,
      docs: { ic: docSvg('ic', cust.name, fmtIC(cust.ic)), licence: docSvg('licence', cust.name, cust.licence), bill: docSvg('bill', cust.name, cust.address.slice(0, 24)), student: cust.student ? docSvg('student', cust.name, 'No. pelajar 2023' + (100000 + who)) : null },
      receipt: receiptSvg(id, rm(BIZ.deposit)), status, verified: status !== 'pending', handover: null, ret: null, ext: [], depositStatus: status === 'cancelled' ? 'forfeit' : 'held', notes: o.notes || '' }
    bookings.push(b); return b
  }
  const hand = (b, km, fuel = 8) => { b.handover = { at: b.pickupAt, mileage: km, fuel, checks: { ic: true, licence: true, paid: true }, payBy: pick(['DuitNow', 'Tunai']), notes: '', by: pick(['Azlan', 'Shah']) } }
  const back = (b, km, fuel = 8, charges = [], refunded = true) => {
    const total = charges.reduce((a, x) => a + x.amount, 0)
    b.ret = { at: b.returnAt, mileage: km, fuel, notes: '', charges, refund: Math.max(0, BIZ.deposit - total), owe: Math.max(0, total - BIZ.deposit), refundBy: addWorkingDays(b.returnAt, BIZ.refundDays), refundedAt: refunded ? addWorkingDays(b.returnAt, 2) : null }
    b.depositStatus = !b.ret.refund ? 'used' : refunded ? 'refunded' : 'due'
  }

  // History: each car rented on and off over the past 6 months, all returned.
  const start = new Date(); start.setDate(start.getDate() - 185)
  for (const c of cars) {
    let day = Math.floor(rnd() * 6); let odo = c.mileage
    while (day < 177) {
      const len = 1 + Math.floor(rnd() * (c.cat === 'Van' ? 3 : 4)); const h = pick(['09:00', '10:00', '12:00', '15:00'])
      const who = Math.floor(rnd() * PEOPLE.length)
      if (rnd() < 0.08) { mk(c.id, at(day, h, start), at(day + len, h, start), who, 'cancelled') } else {
        const deliv = rnd() < 0.25
        const b = mk(c.id, at(day, h, start), at(day + len, h, start), who, 'returned', { pickupLoc: deliv ? 'delivery' : 'office', address: deliv ? PEOPLE[who][3] : '', deliveryFee: deliv ? 2000 : null })
        const km = len * (80 + Math.floor(rnd() * 170)); hand(b, odo); odo += km
        const ch = who === 8 && day > 90 ? [{ label: 'Lewat 26 jam (1 hari + 2 jam × RM20)', amount: b.q.daily + 2 * BIZ.lateFeePerHour }] : rnd() < 0.1 ? [{ label: 'Minyak kurang 2 bar', amount: 2 * BIZ.fuelFeePerBar }] : []
        back(b, odo, ch.length && ch[0].label.startsWith('Minyak') ? 6 : 8, ch)
      }
      day += len + 2 + Math.floor(rnd() * (c.daily > 20000 ? 12 : 7))
    }
    c.mileage = odo
  }
  const cs = (id) => cars.find((c) => c.id === id)
  cs('c3').serviceAt = Math.ceil((cs('c3').mileage + 300) / 100) * 100
  for (const c of cars) c.serviceAt ??= Math.ceil((c.mileage + 1500) / 10000) * 10000

  // Two recent returns with deposits still to refund.
  const recent = bookings.filter((b) => b.status === 'returned').sort((a, b) => b.returnAt.localeCompare(a.returnAt)).slice(0, 2)
  for (const b of recent) { b.depositStatus = 'due'; b.ret.refundedAt = null }

  // Now: cars out, pickups and returns today, upcoming bookings.
  const now = new Date(); const late = new Date(now - 2 * 36e5); late.setMinutes(late.getMinutes() < 30 ? 0 : 30, 0, 0)
  hand(mk('c2', dt(new Date(late - 3 * 864e5)), dt(late), 2, 'ongoing', { destination: 'Kuantan' }), cs('c2').mileage)
  hand(mk('c6', at(-1, '09:00'), at(2, '18:00'), 0, 'ongoing', { pickupLoc: 'delivery', address: PEOPLE[0][3], deliveryFee: 1500, destination: 'Balik kampung, Ipoh' }), cs('c6').mileage)
  hand(mk('c9', at(-2, '10:00'), at(0, '20:00'), 5, 'ongoing', { destination: 'Cameron Highlands' }), cs('c9').mileage)
  mk('c4', at(0, '15:00'), at(2, '15:00'), 3, 'confirmed', { notes: 'Ambil sendiri, datang dengan suami' })
  mk('c3', at(1, '08:00'), at(3, '08:00'), 6, 'confirmed', { pickupLoc: 'delivery', address: 'Kolej Kediaman Pelajar, Puncak Alam (pintu utama)', deliveryFee: 1000, destination: 'Melaka' })
  mk('c1', at(1, '10:00'), at(1, '20:00'), 8, 'pending', { created: at(0, '07:40'), destination: 'Shah Alam' })
  mk('c8', at(3, '14:00'), at(6, '14:00'), 1, 'pending', { pickupLoc: 'delivery', address: 'Kolej Kediaman Pelajar, Puncak Alam', created: at(0, '08:15'), destination: 'Balik kampung, Kota Bharu' })
  mk('c10', at(4, '11:00'), at(7, '11:00'), 9, 'confirmed', { notes: 'Bawa keluarga 7 orang' })
  mk('c5', at(5, '10:00'), at(12, '10:00'), 7, 'confirmed')
  mk('c7', at(8, '14:00'), at(10, '14:00'), 4, 'pending', { created: at(-1, '21:05') })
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
export const useDB = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => state, () => state)
export const carOf = (id) => state?.cars.find((c) => c.id === id)
function quoteWith(cars, req) { const prev = state; state = { cars }; try { return quote(req) } finally { state = prev } }

// When a booking holds its car: from pickup until return plus cleaning time. A car still out after its return time stays blocked.
const span = (b) => {
  const end = b.status === 'ongoing' ? Math.max(+new Date(b.returnAt), Date.now()) : +new Date(b.returnAt)
  return [+new Date(b.pickupAt), end + BIZ.bufferHours * 36e5]
}
const holds = (b) => ['pending', 'confirmed', 'ongoing'].includes(b.status)
const reqOf = (b, patch = {}) => ({ carId: b.carId, pickupAt: b.pickupAt, returnAt: b.returnAt, pickupLoc: b.pickupLoc, returnLoc: b.returnLoc, deliveryFee: b.deliveryFee, ...patch })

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
    return set({ ...state, seq: state.seq + 1, bookings: [...state.bookings, { ...b, id, created: nowDT(), status: 'pending', verified: false, handover: null, ret: null, ext: [], depositStatus: 'held' }] }) ? id : null
  },
  update(id, patch) { return set({ ...state, bookings: state.bookings.map((b) => (b.id === id ? { ...b, ...patch } : b)) }) },
  setDeliveryFee(b, fee) { return db.update(b.id, { deliveryFee: fee, q: quote(reqOf(b, { deliveryFee: fee })) }) },
  // Extend a rental: only if the car is not booked by someone else in the extra time.
  extend(b, newReturn, paidBy) {
    if (new Date(newReturn) <= new Date(b.returnAt)) return 'Tarikh baru perlu selepas tarikh pulang sekarang'
    const clash = db.conflicts(b.carId, b.returnAt, newReturn, b.id)
    if (clash.length) return `Kereta dah ditempah (${clash.map((x) => x.id).join(', ')}). Tak boleh sambung sampai tarikh ni.`
    const q = quote(reqOf(b, { returnAt: newReturn })); const extra = q.total - b.q.total
    return db.update(b.id, { returnAt: newReturn, q, ext: [...(b.ext || []), { at: nowDT(), from: b.returnAt, to: newReturn, extra, paidBy }] }) ? null : 'Storan browser penuh'
  },
  updateCar(id, patch) { return set({ ...state, cars: state.cars.map((c) => (c.id === id ? { ...c, ...patch } : c)) }) },
  addCar(c) { const id = 'c' + (Math.max(...state.cars.map((x) => +x.id.slice(1))) + 1); return set({ ...state, cars: [...state.cars, { ...c, id }] }) ? id : null },
  setBlacklist(ic, reason) { const bl = { ...state.blacklist }; if (reason) bl[icDigits(ic)] = reason; else delete bl[icDigits(ic)]; return set({ ...state, blacklist: bl }) },
  blacklisted: (ic) => state.blacklist[icDigits(ic)],
  find: (id, phone) => state.bookings.find((b) => b.id === id.trim().toUpperCase() && b.cust.phone.slice(-7) === phone.replace(/\D/g, '').slice(-7)),
}

/* ---------- derived numbers ---------- */
export const extraCharges = (b) => (b.ret?.charges || []).reduce((a, x) => a + x.amount, 0)
export const earned = (b) => (['confirmed', 'ongoing', 'returned'].includes(b.status) ? b.q.total + extraCharges(b) : b.depositStatus === 'forfeit' && b.receipt ? BIZ.deposit : 0)
export const isOverdue = (b) => b.status === 'ongoing' && Date.now() > +new Date(b.returnAt) + BIZ.graceMins * 6e4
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
export const balanceDue = (b) => b.q.total // rental and delivery are paid before the key is handed over; the deposit is separate

/* ---------- WhatsApp messages ---------- */
export function messages(b) {
  const c = carOf(b.carId); const first = b.cust.name.split(' ')[0]
  const fee = b.q.feeTbc ? '\n🚚 Caj hantar: akan dimaklumkan' : ''
  return {
    confirm: `Salam ${first}, tempahan ${b.id} disahkan ✅\n\n🚗 ${c.name} (${c.plate})\n📅 Ambil: ${fmtDT(b.pickupAt)}, ${where(b, b.pickupLoc)}\n📆 Pulang: ${fmtDT(b.returnAt)}, ${where(b, b.returnLoc)}\n💰 Sewa: ${rm(b.q.total)} (${fmtDays(b.q)})${fee}\n💵 Deposit ${rm(BIZ.deposit)}: dah diterima\n\n*Pembayaran dan dokumen clear baru diberi kunci kereta.*\n\nTerima kasih pilih ${BIZ.name} 🚗`,
    fee: `Salam ${first}, caj hantar untuk tempahan ${b.id} ke ${b.address}: ${rm(b.q.fees[0]?.amount || 0)}. Jumlah sewa termasuk caj hantar: ${rm(b.q.total)}.`,
    remind: `Salam ${first}, peringatan: ${c.name} (${c.plate}) sedia ${fmtDT(b.pickupAt)}, ${where(b, b.pickupLoc)}. Sila sediakan baki sewa ${rm(balanceDue(b))} dan bawa IC serta lesen asal.`,
    returnRemind: `Salam ${first}, peringatan mesra: ${c.name} (${c.plate}) perlu dipulangkan ${fmtDT(b.returnAt)}. Pastikan minyak sama seperti masa ambil. Nak tambah hari? Beritahu kami sebelum tamat sewa.`,
    late: `Salam ${first}, ${c.name} (${c.plate}) sepatutnya dipulangkan ${fmtDT(b.returnAt)}. Denda ${rm(BIZ.lateFeePerHour)} sejam dikenakan (lebih ${BIZ.lateHourCap} jam: caj separuh hari). Boleh maklumkan bila sampai?`,
    refund: `Salam ${first}, terima kasih sewa dengan ${BIZ.name} 🙏 Deposit ${rm(b.ret?.refund ?? BIZ.deposit)} akan dipulangkan dalam ${BIZ.refundDays} hari bekerja. Jumpa lagi!`,
    refunded: `Salam ${first}, deposit ${rm(b.ret?.refund ?? BIZ.deposit)} untuk tempahan ${b.id} dah dipulangkan. Terima kasih! 🚗`,
  }
}

// Load last, once every helper above exists (the seed uses them).
state = load()
