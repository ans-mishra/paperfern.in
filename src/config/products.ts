import type { FluteType } from '../three/Board';
import type { KraftTone, PrintStyle } from '../three/textures';

export interface Product {
  id: string;
  name: string;
  short: string;
  description: string;
  construction: { ply: 3 | 5; flutes: FluteType[]; label: string };
  suited: string[];
  model:
    | { kind: 'box'; dims: { l: number; w: number; h: number }; thickness: number; tone: KraftTone; print: PrintStyle; handles?: boolean; pallet?: boolean }
    | { kind: 'sheets' };
}

export const PRODUCTS: Product[] = [
  {
    id: '3-ply',
    name: '3-Ply Corrugated Boxes',
    short: '3-Ply',
    description: 'A single fluted medium bonded between two kraft liners. Light, rigid and economical for everyday shipping and storage.',
    construction: { ply: 3, flutes: ['C'], label: 'Liner · Flute · Liner' },
    suited: ['Light to medium loads', 'Retail & e-commerce shipping', 'Inner and secondary packaging'],
    model: { kind: 'box', dims: { l: 1.6, w: 1.1, h: 1.1 }, thickness: 0.03, tone: 'natural', print: 'brand' },
  },
  {
    id: '5-ply',
    name: '5-Ply Corrugated Boxes',
    short: '5-Ply',
    description: 'Two fluted mediums and three liners for higher stacking strength and puncture resistance on heavier goods.',
    construction: { ply: 5, flutes: ['C', 'B'], label: 'Liner · Flute · Liner · Flute · Liner' },
    suited: ['Heavier and fragile goods', 'Export and long-haul transit', 'High stacking in warehouses'],
    model: { kind: 'box', dims: { l: 1.7, w: 1.25, h: 1.25 }, thickness: 0.055, tone: 'dark', print: 'brand' },
  },
  {
    id: 'e-flute',
    name: 'E-Flute Packaging',
    short: 'E-Flute',
    description: 'A fine, low-profile flute with a smooth printing surface — ideal for compact cartons, mailers and premium retail packs.',
    construction: { ply: 3, flutes: ['E'], label: 'Liner · Fine flute · Liner' },
    suited: ['Retail and shelf-ready packs', 'Mailers and compact cartons', 'High-quality print surfaces'],
    model: { kind: 'box', dims: { l: 1.3, w: 1.0, h: 0.45 }, thickness: 0.016, tone: 'white', print: 'brand' },
  },
  {
    id: 'printed',
    name: 'Printed Corrugated Boxes',
    short: 'Printed',
    description: 'Flexo-printed boxes carrying your logo, product information and handling marks, so the shipper becomes part of the brand.',
    construction: { ply: 3, flutes: ['B'], label: 'Printed outer liner' },
    suited: ['Brand presentation', 'Product and handling information', 'Retail-ready shipping'],
    model: { kind: 'box', dims: { l: 1.6, w: 1.1, h: 1.1 }, thickness: 0.03, tone: 'natural', print: 'retail' },
  },
  {
    id: 'die-cut',
    name: 'Die-Cut Boxes',
    short: 'Die-Cut',
    description: 'Custom profiles punched with a steel-rule die — hand-holds, vents, windows, inserts and self-locking structures.',
    construction: { ply: 3, flutes: ['C'], label: 'Custom die-cut profile' },
    suited: ['Hand-holds and ventilation', 'Inserts and partitions', 'Self-locking structures'],
    model: { kind: 'box', dims: { l: 1.6, w: 1.1, h: 1.1 }, thickness: 0.03, tone: 'light', print: 'brand', handles: true },
  },
  {
    id: 'sheets',
    name: 'Corrugated Sheets',
    short: 'Sheets',
    description: 'Flat corrugated board supplied as sheets for converting, layer pads, partitions and protective interleaving.',
    construction: { ply: 3, flutes: ['C'], label: '3-ply or 5-ply board' },
    suited: ['Layer pads and dividers', 'Converting and fabrication', 'Surface protection'],
    model: { kind: 'sheets' },
  },
  {
    id: 'industrial',
    name: 'Customised Industrial Packaging',
    short: 'Industrial',
    description: 'Heavy-duty corrugated packaging engineered around a specific product, load and route — sized, reinforced and palletised to suit.',
    construction: { ply: 5, flutes: ['A', 'C'], label: 'Heavy-duty multi-wall board' },
    suited: ['Machinery and components', 'Bulk and unitised loads', 'Pallet-based shipping'],
    model: { kind: 'box', dims: { l: 2.0, w: 1.5, h: 1.4 }, thickness: 0.06, tone: 'dark', print: 'mono', pallet: true },
  },
];
