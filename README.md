# SMP Electricals & Hardware

Website for an electrical and hardware shop. Customers browse products with MRP and shop price,
see current offers and services, and order on **WhatsApp**. There is no cart or online payment.

- **Angular 21** (standalone components, signals, zoneless), TypeScript
- **No backend.** All content lives in JSON files in `public/data/`
- Admin panel in `src/admin/` (Bootstrap, ng-select, AG Grid, ng-bootstrap datepicker, SweetAlert2)

## Quick start

```bash
npm install
npm start            # http://localhost:4200
npm test             # unit tests
npm run build        # production build -> dist/smp-electrical/browser
```

## Pages

| Route | Page |
|---|---|
| `/` | Home: search, quick enquiry, categories, offers, deals, brands, new arrivals, services, visit us |
| `/products` | All products with category, brand, price, stock and offer filters |
| `/products/:slug` | Product detail: MRP, our price, discount, quantity, specs, order on WhatsApp |
| `/offers` | Current offers and their products |
| `/services` | Electrician, plumbing, delivery and bulk orders |
| `/about`, `/contact` | About the shop, address, phone, hours and map |
| `/admin` | Admin panel |

## Admin

Open `/admin` and sign in with **admin / smp@admin**. Change the passcode before going live: put
the SHA-256 hash of the new passcode in `adminPasscodeSha256` in
`src/app/core/config/app-config.ts`.

The admin manages products, brands, offers and shop settings. Changes are saved as drafts in the
browser, so you can see them on the website straight away. To make them live for everyone:

1. Open **Publish** and download the JSON files.
2. Replace the files in `public/data/` with them.
3. Build and deploy again.

Categories, enquiries and admin users are UI-only screens for now. They are ready for a backend
later.

## Before going live

- [ ] Fill in the shop address, WhatsApp number, phone, email and GSTIN in **Shop settings**
      (or `public/data/settings.json`). Until a WhatsApp number is set, order buttons show
      "Contact the shop".
- [ ] Replace the demo products. They use made-up brand names and drawn images. Use
      **Delete demo products** on the Products page and add the real stock.
- [ ] Add real brands and offers.
- [ ] Change the admin passcode.

## Project layout

```
public/data/          products.json, brands.json, offers.json, settings.json
public/demo/          demo product and category images
src/app/core/         models, config, services (content, products, WhatsApp, SEO)
src/app/shared/       header, footer, product card, offer banner, quick enquiry
src/app/features/     website pages
src/admin/            admin panel (separate routes and styles)
```
