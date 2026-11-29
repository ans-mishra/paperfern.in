import type { FluteType } from '../three/Board';
import type { KraftTone, PrintStyle } from '../three/textures';

export interface Product {
  id: string;
  name: string;
  short: string;
  description: string;
  construction: { ply: 3 | 5 | 7; flutes: FluteType[]; label: string; /** Replaces the "n-ply · X-flute" line, e.g. for PP. */ board?: string };
  suited: string[];
  model:
    | { kind: 'box'; dims: { l: number; w: number; h: number }; thickness: number; tone: KraftTone; print: PrintStyle; handles?: boolean; pallet?: boolean }
    | { kind: 'sheets' }
    | { kind: 'pp'; dims: { l: number; w: number; h: number }; rows: number; cols: number };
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
    id: '7-ply',
    name: '7-Ply Corrugated Boxes',
    short: '7-Ply',
    description: 'Three fluted mediums and four liners for the heaviest loads — maximum stacking strength and rigidity for industrial and export shipments.',
    construction: { ply: 7, flutes: ['C', 'B', 'C'], label: 'Liner · Flute · Liner · Flute · Liner · Flute · Liner' },
    suited: ['Very heavy and high-value goods', 'Export and long-distance freight', 'Tall pallet stacks'],
    model: { kind: 'box', dims: { l: 1.8, w: 1.3, h: 1.3 }, thickness: 0.075, tone: 'dark', print: 'mono' },
  },
  {
    id: 'narrow-flute',
    name: 'Narrow Flute Packaging',
    short: 'Narrow Flute',
    description: 'Fine, low-profile flutes such as E-flute with a smooth printing surface — ideal for compact cartons, mailers and premium retail packs.',
    construction: { ply: 3, flutes: ['E'], label: 'Liner · Narrow flute · Liner' },
    suited: ['Retail and shelf-ready packs', 'Mailers and compact cartons', 'High-quality print surfaces'],
    model: { kind: 'box', dims: { l: 1.3, w: 1.0, h: 0.45 }, thickness: 0.016, tone: 'white', print: 'brand' },
  },
  {
    id: 'printed',
    name: 'Flexo Printed Boxes',
    short: 'Flexo Printed',
    description: 'Flexo-printed boxes carrying your logo, product information and handling marks, so the shipper becomes part of the brand.',
    construction: { ply: 3, flutes: ['B'], label: 'Printed outer liner' },
    suited: ['Brand presentation', 'Product and handling information', 'Retail-ready shipping'],
    model: { kind: 'box', dims: { l: 1.6, w: 1.1, h: 1.1 }, thickness: 0.03, tone: 'natural', print: 'retail' },
  },
  {
    id: 'offset-printed',
    name: 'Offset Printed Cartons',
    short: 'Offset Printed',
    description: 'Fluted cartons with offset-printed outer sheets for sharp, full-colour graphics — made as inner cartons and outer shippers.',
    construction: { ply: 3, flutes: ['E'], label: 'Offset-printed liner · Flute · Liner' },
    suited: ['Inner and outer cartons', 'Full-colour retail graphics', 'Product and gift packaging'],
    model: { kind: 'box', dims: { l: 1.3, w: 0.9, h: 1.0 }, thickness: 0.02, tone: 'white', print: 'offset' },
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
  {
    id: 'pp-boxes',
    name: 'Corrugated PP Boxes',
    short: 'PP Boxes',
    description: 'Boxes and trays in corrugated polypropylene (twin-wall PP) — light, washable, moisture-resistant and reusable, with covers and optional partition grids. Made as inner and outer boxes.',
    construction: { ply: 3, flutes: [], label: 'PP skin · Ribs · PP skin', board: 'Corrugated polypropylene (twin-wall)' },
    suited: ['Reusable and returnable packaging', 'Moisture-sensitive or washable use', 'Partitioned trays for parts and components'],
    model: { kind: 'pp', dims: { l: 1.0, w: 1.7, h: 0.5 }, rows: 8, cols: 16 },
  },
];
