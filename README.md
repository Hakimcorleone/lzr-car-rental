# LZR Kereta Sewa Puncak Alam

Booking website and management system demo for LZR Kereta Sewa, a car rental business in Puncak Alam.

Stack: Vite, React, Tailwind CSS v4, shadcn/ui-style components, lucide icons.

## Views (switch from the top bar)

- **Customer**
  - Search by pickup and return date and time. Pick up at LZR, or have the car delivered (fee depends on area).
  - Fleet (LZR's Perodua line-up) with live availability, daily and half-day rates, unlimited KM, and a discount for longer rentals ("lebih hari, lebih murah").
  - 4-step booking, replacing the WhatsApp rental form:
    1. Trip, with destination.
    2. Renter: name, IC, phone, licence, address, emergency contact name, relationship and phone.
    3. Documents: IC, licence, water or electricity bill, and student card for students.
    4. RM100 deposit receipt and agreement to the terms.
  - Booking lookup, rental terms and FAQ.
- **Owner**
  - Dashboard: pending checks, today's handovers and returns, cars out, monthly revenue and utilisation.
  - Alerts: late returns, deposits to refund, delivery fees to set, roadtax, insurance and service due.
  - Bookings with search and filters.
  - Booking detail:
    - Document check, blacklist and licence warnings, double-booking check.
    - Set the delivery fee, confirm, hand over (only once payment and original IC and licence are checked).
    - Extend the rental.
    - Receive the car back with LZR's charges: late fee (RM20 per hour up to 6 hours, then half day, then full day), RM20 per fuel bar short, RM50 smoke, RM50 alcohol, RFID toll, damage or summons.
    - Deposit refund within 5 working days. A cancelled booking forfeits the deposit.
    - Printable rental agreement with the terms, and WhatsApp message templates.
  - 14-day timeline per car, fleet management, customers with blacklist, 6-month report.
- **Staf kaunter**: today's and tomorrow's handovers and returns, late returns first.

- **Car photos**: the owner uploads a photo for each car (Kereta → edit). Without one, the site shows a drawing.

## SEO

- The build pre-renders the customer page into `dist/index.html` (`src/entry-server.jsx`, `scripts/prerender.js`), so search engines and WhatsApp/Facebook link previews see the full content without running JavaScript.
- Malay title, description, Open Graph and share image (`public/og-image.jpg`), canonical URL.
- Structured data: `AutoRental` (business, address, phone, models with daily rates), `FAQPage` from the same FAQ text shown on the page (`src/content.js`), `WebSite`.
- `public/robots.txt` and `public/sitemap.xml`.
- **The demo is set to `noindex`**, so Google won't list a page where bookings don't reach LZR. At launch on LZR's own domain: set `robots` to `index, follow` in `index.html`, and change the domain in `index.html`, `BIZ.url` (`src/store.js`), `robots.txt` and `sitemap.xml`. Then submit the sitemap in Google Search Console and create a Google Business Profile with the same name, address and phone.

Demo data lives in the browser (localStorage). Cars, rates, customers and staff names are sample values. A production version replaces `src/store.js` with a database and adds login.

## Run

```
npm install
npm run dev
npm run build
```

Deploys as a static site (build command `npm run build`, output `dist`).
