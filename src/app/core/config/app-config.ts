// Shop details (address, phone, WhatsApp, hours) are in public/data/settings.json, not here.
export const APP_CONFIG = {
  // e.g. 'https://www.smpelectricals.in'. Leave empty to use the current domain.
  siteUrl: '',

  dataUrls: {
    products: 'data/products.json',
    categories: 'data/categories.json',
    brands: 'data/brands.json',
    offers: 'data/offers.json',
    settings: 'data/settings.json',
  },

  // SHA-256 of the admin password (default: smp@admin). To change it:
  // node -e "console.log(require('crypto').createHash('sha256').update('NEW-PASSWORD').digest('hex'))"
  adminPasscodeSha256: 'eb31ea1fff25c7521c9093da17608f43c7c79f0d4c9608058b49f9f359c7341c',
} as const;
