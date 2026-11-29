/**
 * PaperFern site configuration.
 *
 * Everything that describes the business and has not been confirmed lives here,
 * so it can be edited without touching components. Fields left `null` are hidden
 * in the UI rather than shown with made-up values. Do not add capacities,
 * certifications, client names or statistics unless they are verified.
 */

export interface SiteConfig {
  name: string;
  legalName: string | null;
  tagline: string;
  description: string;
  url: string;
  contact: {
    /** Indian mobile numbers as 10 digits; displayed as +91 xxxxx xxxxx. The first is the primary line. */
    phones: { number: string; label: string }[];
    /** WhatsApp number (10 digits). Null hides WhatsApp everywhere. */
    whatsapp: string | null;
    emails: string[];
    /** Full street address. When null, the map stays hidden and only the city shows. */
    address: string | null;
    city: string;
    state: string;
    country: string;
    /** Google Maps embed URL ("Share > Embed a map > src"). Shown only when address is set. */
    mapEmbedUrl: string | null;
    hours: string | null;
  };
  social: { label: string; href: string }[];
  /** Optional verified figures. Leave empty until confirmed; the UI renders nothing for an empty list. */
  verifiedFacts: { label: string; value: string }[];
  /** Optional photography per industry slug, e.g. { pharmaceuticals: '/images/pharma.webp' }. */
  industryPhotos: Partial<Record<string, string>>;
}

const env = import.meta.env;

export const site: SiteConfig = {
  name: 'PaperFern',
  legalName: 'Paperfern Packaging Pvt. Ltd.',
  tagline: 'Engineered to Protect. Crafted from Paper.',
  description:
    'PaperFern manufactures corrugated boxes, sheets and industrial packaging in Vapi, Gujarat — built to specification, printed to brand, and made from recyclable paper.',
  url: (env.VITE_SITE_URL as string) || 'https://www.paperfern.in',
  contact: {
    phones: [
      { number: '9737509269', label: 'Primary' },
      { number: '9725544004', label: 'Alternate' },
      { number: '9033349000', label: 'Alternate' },
    ],
    whatsapp: '9737509269', // primary line
    emails: ['info@paperfern.in', 'info@paperfern.co.in'],
    address: null, // e.g. 'Plot No. __, GIDC Phase __, Vapi, Gujarat 396195'
    city: 'Vapi',
    state: 'Gujarat',
    country: 'India',
    mapEmbedUrl: null,
    hours: null,
  },
  social: [],
  verifiedFacts: [],
  industryPhotos: {},
};

export const nav = [
  { id: 'about', label: 'About' },
  { id: 'manufacturing', label: 'Manufacturing' },
  { id: 'products', label: 'Products' },
  { id: 'industries', label: 'Industries' },
  { id: 'sustainability', label: 'Sustainability' },
  { id: 'contact', label: 'Contact' },
];
