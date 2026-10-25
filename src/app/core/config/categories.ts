import { Category } from '../models';

export const CATEGORIES: Category[] = [
  {
    slug: 'wires-cables',
    name: 'Wires & Cables',
    blurb: 'House wires, flexible and armoured cables',
    icon: 'wire',
  },
  {
    slug: 'switches-sockets',
    name: 'Switches & Sockets',
    blurb: 'Modular switches, sockets and plates',
    icon: 'switch',
  },
  {
    slug: 'lighting',
    name: 'Lighting',
    blurb: 'LED bulbs, battens, panels and outdoor lights',
    icon: 'bulb',
  },
  { slug: 'fans', name: 'Fans', blurb: 'Ceiling, wall and exhaust fans', icon: 'fan' },
  {
    slug: 'mcb-db',
    name: 'MCB & DB',
    blurb: 'MCBs, RCCBs, isolators and distribution boards',
    icon: 'mcb',
  },
  {
    slug: 'extension-boards',
    name: 'Extension Boards',
    blurb: 'Spike guards and extension cords',
    icon: 'extension',
  },
  {
    slug: 'plumbing',
    name: 'Pipes & Plumbing',
    blurb: 'PVC and CPVC pipes, fittings and valves',
    icon: 'pipe',
  },
  {
    slug: 'taps-sanitary',
    name: 'Taps & Sanitary',
    blurb: 'Taps, showers and bathroom fittings',
    icon: 'tap',
  },
  {
    slug: 'hand-tools',
    name: 'Hand Tools',
    blurb: 'Hammers, screwdrivers, pliers and spanners',
    icon: 'hammer',
  },
  {
    slug: 'power-tools',
    name: 'Power Tools',
    blurb: 'Drills, grinders and accessories',
    icon: 'drill',
  },
  {
    slug: 'fasteners',
    name: 'Screws & Fasteners',
    blurb: 'Screws, nails, anchors and bolts',
    icon: 'screw',
  },
  {
    slug: 'paints-adhesives',
    name: 'Paints & Adhesives',
    blurb: 'Paints, primers, sealants and glue',
    icon: 'paint',
  },
];

export const categoryBySlug = (slug: string | null | undefined): Category | undefined =>
  CATEGORIES.find((c) => c.slug === slug);

export const categoryName = (slug: string): string => categoryBySlug(slug)?.name ?? slug;

export const categoryIcon = (slug: string): string =>
  `demo/categories/${categoryBySlug(slug)?.icon ?? 'box'}.svg`;
