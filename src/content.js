// Customer-facing copy shared by the page and the SEO data (FAQ rich results must match what's on the page).
import { BIZ, rm } from '@/store'

const [[d2, p2], [d1, p1]] = BIZ.longStay

export const FAQ = [
  ['Berapa harga sewa kereta di Puncak Alam?', `Harga ikut model dan tempoh. Pilih tarikh di atas untuk tengok harga penuh setiap kereta, termasuk kadar separuh hari. Lebih hari, lebih murah: diskaun ${p1}% untuk ${d1} hari ke atas dan ${p2}% untuk ${d2} hari ke atas.`],
  ['Ada had KM?', 'Tiada. Semua kereta LZR unlimited KM, jadi boleh balik kampung atau jalan jauh tanpa caj tambahan ikut jarak.'],
  ['Dokumen apa yang perlu?', 'IC, lesen memandu dan bil air atau api. Kalau pelajar, sertakan kad pelajar. Semua boleh upload terus masa tempah.'],
  ['Pelajar UiTM Puncak Alam boleh sewa?', 'Boleh. Upload kad pelajar bersama IC, lesen dan bil. Kami boleh hantar kereta ke kolej kediaman (caj ikut kawasan).'],
  ['Berapa deposit?', `Deposit ${rm(BIZ.deposit)} sahaja, dibayar masa tempah. Dipulangkan dalam ${BIZ.refundDays} hari bekerja selepas kereta dipulangkan. Denda minyak, lewat atau lain-lain ditolak dari deposit.`],
  ['Kalau saya batal tempahan?', `Deposit ${rm(BIZ.deposit)} tidak dipulangkan jika tempahan dibatalkan.`],
  ['Boleh tambah hari?', 'Boleh, maklumkan sebelum tamat sewa. Tak boleh kalau kereta dah ditempah orang lain pada tarikh tu. Bayaran tambahan ditransfer terus lepas setuju.'],
  ['Kalau pulang awal, ada refund?', 'Tiada pemulangan duit sewa jika kereta dipulangkan lebih awal dari waktu dalam perjanjian.'],
  ['Boleh hantar kereta ke rumah atau kolej?', 'Boleh. Caj hantar berlainan ikut kawasan, kami maklumkan melalui WhatsApp sebelum sahkan.'],
]

export const MODELS = 'Perodua Axia, Bezza, Myvi dan Alza'
export const ABOUT = `${BIZ.short} ialah syarikat kereta sewa di Bandar Puncak Alam, Selangor. Kami sewakan ${MODELS} secara harian, separuh hari dan untuk tempoh panjang. Sesuai untuk pelajar UiTM Puncak Alam, keluarga yang nak balik kampung, dan sesiapa yang perlukan kereta sementara di Puncak Alam dan kawasan sekitar.`
