export type StockStatus = 'In stock' | 'Low stock' | 'Out of stock' | 'On order';

export type Unit = 'piece' | 'pair' | 'set' | 'box' | 'pack' | 'metre' | 'coil' | 'kg' | 'litre';

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  slug: string;
  // shop's own code (SKU), e.g. SMP-SW-101
  code: string;
  name: string;
  description: string;
  categories: string[];
  brand: string;
  // prices in INR; mrp may be null when the item has no printed MRP
  mrp: number | null;
  price: number | null;
  unit: Unit;
  specs: ProductSpec[];
  // e.g. demo/products/switch.svg, or a full URL
  images: string[];
  stockStatus: StockStatus;
  quantity: number | null;
  isNew: boolean;
  isFeatured: boolean;
  onOffer: boolean;
  published: boolean;
  // sample product, shown with a "Demo" label
  demo: boolean;
  // deleted products stay in the file so they can be restored from the admin
  deleted?: boolean;
  deletedAt?: string | null;
  createdAt: string;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  // optional logo image; the name is shown when there is no logo
  logo: string;
  active: boolean;
  displayOrder: number;
}

export type OfferColor = 'blue' | 'amber' | 'green' | 'dark';

export interface Offer {
  id: string;
  title: string;
  description: string;
  // short text on the badge, e.g. "Up to 25% off"
  badge: string;
  // products in the offer, by code
  productCodes: string[];
  color: OfferColor;
  startDate: string | null;
  endDate: string | null;
  active: boolean;
}

export type ServiceIcon = 'bolt' | 'drop' | 'truck' | 'box' | 'tool';

export interface ShopService {
  title: string;
  description: string;
  icon: ServiceIcon;
}

export interface ShopSettings {
  shopName: string;
  tagline: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
  phone: string;
  // digits only, with country code, e.g. 919876543210
  whatsappNumber: string;
  email: string;
  gstin: string;
  openingHours: { days: string; hours: string }[];
  mapsQuery: string;
  directions: string;
  services: ShopService[];
}

// A category with parentId null is a group (e.g. "Electrical"). Products are tagged with the
// categories inside a group, and opening a group shows the products of all its categories.
export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string;
  parentId: string | null;
  displayOrder: number;
  active: boolean;
  // Featured: shown in the header row, on the home page and in the footer.
  showInMenu: boolean;
  metaTitle: string;
  metaDescription: string;
  updatedAt: string;
}
