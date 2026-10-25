// Records for the planned backend tables. Kept in localStorage for now (see LocalCollection).

export type AdminRole = 'Admin' | 'Staff';

export interface AdminUser {
  id: string;
  fullName: string;
  username: string;
  email: string;
  mobile: string;
  role: AdminRole;
  active: boolean;
  lastLogin: string | null;
  createdAt: string;
}

export type EnquirySource = 'WhatsApp' | 'Phone call' | 'Walk-in' | 'Website';
export type EnquiryStatus = 'New' | 'Contacted' | 'Follow-up' | 'Converted' | 'Closed';

export interface Enquiry {
  id: string;
  date: string;
  customerName: string;
  mobile: string;
  email: string;
  productCode: string;
  productName: string;
  source: EnquirySource;
  status: EnquiryStatus;
  message: string;
  followUpDate: string | null;
  assignedTo: string;
  notes: string;
}

export type OrderSource = 'WhatsApp' | 'Phone call' | 'Walk-in';
export type OrderStatus = 'New' | 'Confirmed' | 'Packed' | 'Delivered' | 'Cancelled';

export interface OrderItem {
  code: string;
  name: string;
  quantity: number;
  // Price per unit agreed with the customer; null for "ask for price" items not yet quoted.
  price: number | null;
}

export interface Order {
  id: string;
  ref: string;
  date: string;
  customerName: string;
  mobile: string;
  source: OrderSource;
  status: OrderStatus;
  items: OrderItem[];
  total: number;
  notes: string;
  updatedAt: string;
}
