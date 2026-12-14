# LZR Car Rental

Booking website and management system demo for a car rental business.

Stack: Vite, React, Tailwind CSS v4, shadcn/ui-style components, lucide icons.

## Views (switch from the top bar)

- **Customer**: search by pickup and return date/time and location, fleet with live availability per car, 4-step booking (trip, add-ons and promo code, driver details with IC and licence upload, payment receipt upload), booking lookup by booking number and phone, rental terms, FAQ.
- **Owner**: dashboard (pending checks, pickups and returns today, cars out, monthly revenue, utilisation, alerts for late returns, roadtax, insurance and service), bookings with search and filters, booking detail (document check, blacklist and age/licence warnings, double-booking check, confirm, hand over, receive back with late/fuel/cleaning/damage charges and deposit refund, printable rental agreement, WhatsApp templates), 14-day timeline per car, fleet management (add/edit cars, rates, maintenance), customers with blacklist, 6-month revenue report and per-car performance.
- **Staf kaunter**: today's and tomorrow's handovers and returns, late returns first, handover and return checklists.

Demo data lives in the browser (localStorage). Cars, rates, terms, staff names and phone numbers are sample values. A production version replaces `src/store.js` with a database.

## Run

```
npm install
npm run dev
npm run build
```

Deploys as a static site (build command `npm run build`, output `dist`).
