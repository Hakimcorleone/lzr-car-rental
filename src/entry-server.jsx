// Build-time render of the customer page, so search engines and link previews get real HTML.
import { renderToString } from 'react-dom/server'
import App from './App.jsx'
import { BIZ, db, rm } from './store'
import { ABOUT, FAQ } from './content'

export const render = () => renderToString(<App />)

export function structuredData() {
  const { cars } = db.get()
  const active = cars.filter((c) => c.status === 'active')
  const models = [...new Map(active.map((c) => [c.name, c])).values()]
  const rates = active.map((c) => c.daily)
  const id = BIZ.url + '#perniagaan'
  return [
    {
      '@context': 'https://schema.org', '@type': 'AutoRental', '@id': id,
      name: BIZ.name, alternateName: ['LZR Car Rental', 'LZR Kereta Sewa'], description: ABOUT,
      url: BIZ.url, logo: BIZ.url + 'lzr-logo.png', image: BIZ.url + 'og-image.jpg',
      telephone: '+' + BIZ.wa, priceRange: `${rm(Math.min(...rates))} - ${rm(Math.max(...rates))} sehari`, currenciesAccepted: 'MYR', paymentAccepted: 'DuitNow, Tunai',
      address: { '@type': 'PostalAddress', addressLocality: 'Bandar Puncak Alam', postalCode: '42300', addressRegion: 'Selangor', addressCountry: 'MY' },
      areaServed: { '@type': 'City', name: 'Puncak Alam' },
      contactPoint: { '@type': 'ContactPoint', telephone: '+' + BIZ.wa, contactType: 'customer service', availableLanguage: ['ms', 'en'] },
      makesOffer: models.map((c) => ({
        '@type': 'Offer', itemOffered: { '@type': 'Car', name: c.name, vehicleSeatingCapacity: c.seats, vehicleTransmission: 'Automatik' },
        priceSpecification: { '@type': 'UnitPriceSpecification', price: c.daily / 100, priceCurrency: 'MYR', unitText: 'hari' },
      })),
    },
    {
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    },
    { '@context': 'https://schema.org', '@type': 'WebSite', name: BIZ.name, url: BIZ.url, inLanguage: 'ms-MY', publisher: { '@id': id } },
  ]
}
