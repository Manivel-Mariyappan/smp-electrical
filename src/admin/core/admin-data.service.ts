import { Injectable } from '@angular/core';
import { CATEGORIES, categoryIcon } from '../../app/core/config/categories';
import { AdminCategory, AdminUser, Enquiry } from './admin-models';
import { LocalCollection } from './local-collection';

const now = () => new Date().toISOString();
const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();

// Local data for the screens that don't have an API yet. Swap for HttpClient calls later.
@Injectable({ providedIn: 'root' })
export class AdminDataService {
  readonly categories = new LocalCollection<AdminCategory>('smp.admin.categories', () =>
    CATEGORIES.map((c, i) => ({
      id: `cat-${c.slug}`,
      name: c.name,
      slug: c.slug,
      description: c.blurb,
      image: categoryIcon(c.slug),
      parentId: null,
      displayOrder: i + 1,
      active: true,
      showInMenu: true,
      metaTitle: `${c.name} | SMP Electricals`,
      metaDescription: c.blurb,
      updatedAt: now(),
    })),
  );

  readonly users = new LocalCollection<AdminUser>('smp.admin.users', () => [
    {
      id: 'usr-admin',
      fullName: 'Shop Administrator',
      username: 'admin',
      email: '',
      mobile: '',
      role: 'Admin',
      active: true,
      lastLogin: null,
      createdAt: now(),
    },
  ]);

  readonly enquiries = new LocalCollection<Enquiry>('smp.admin.enquiries', () => [
    {
      id: 'enq-sample-1',
      date: daysAgo(0),
      customerName: 'Sample Customer',
      mobile: '9000000001',
      email: '',
      productCode: 'SMP-WR-101',
      productName: 'FR House Wire 1.5 sq mm (90 m)',
      source: 'WhatsApp',
      status: 'New',
      message: 'Sample enquiry: needs 5 coils for a new house. Please share the bulk price.',
      followUpDate: null,
      assignedTo: 'admin',
      notes: 'Demo row. Delete once real enquiries come in.',
    },
    {
      id: 'enq-sample-2',
      date: daysAgo(2),
      customerName: 'Sample Customer 2',
      mobile: '9000000002',
      email: '',
      productCode: 'SMP-PT-101',
      productName: 'Impact Drill 13 mm 600W',
      source: 'Phone call',
      status: 'Follow-up',
      message: 'Sample enquiry: wants to see the drill at the shop before buying.',
      followUpDate: daysAgo(-1),
      assignedTo: 'admin',
      notes: 'Demo row.',
    },
  ]);
}
